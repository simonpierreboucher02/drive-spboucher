import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { v4 as uuidv4 } from "uuid";
import bcrypt from "bcryptjs";

// POST — create a share link (authenticated)
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const body = await request.json();
  const { nodeId, expiresIn, password } = body as {
    nodeId: string;
    expiresIn?: "1h" | "24h" | "7d" | "30d" | null;
    password?: string;
  };

  if (!nodeId) {
    return NextResponse.json({ error: "nodeId requis" }, { status: 400 });
  }

  const node = await prisma.node.findUnique({ where: { id: nodeId } });
  if (!node) {
    return NextResponse.json({ error: "Node non trouvé" }, { status: 404 });
  }

  let expiresAt: Date | null = null;
  if (expiresIn) {
    const now = new Date();
    switch (expiresIn) {
      case "1h":
        expiresAt = new Date(now.getTime() + 60 * 60 * 1000);
        break;
      case "24h":
        expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        break;
      case "7d":
        expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
        break;
      case "30d":
        expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
        break;
    }
  }

  const token = uuidv4();
  const passwordHash = password ? await bcrypt.hash(password, 10) : null;

  const shareLink = await prisma.shareLink.create({
    data: {
      nodeId,
      token,
      expiresAt,
      passwordHash,
    },
  });

  await logAudit("share.create", nodeId, {
    token,
    hasPassword: !!password,
    expiresAt: expiresAt?.toISOString() ?? null,
  });

  const baseUrl = process.env.BASE_URL || request.nextUrl.origin;

  return NextResponse.json({
    id: shareLink.id,
    token: shareLink.token,
    url: `${baseUrl}/share/${shareLink.token}`,
    expiresAt: shareLink.expiresAt,
    hasPassword: !!passwordHash,
    createdAt: shareLink.createdAt,
  });
}

// GET — list share links for a node (authenticated)
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const nodeId = request.nextUrl.searchParams.get("nodeId");
  if (!nodeId) {
    return NextResponse.json({ error: "nodeId requis" }, { status: 400 });
  }

  const links = await prisma.shareLink.findMany({
    where: { nodeId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    links: links.map((l) => ({
      id: l.id,
      token: l.token,
      expiresAt: l.expiresAt,
      hasPassword: !!l.passwordHash,
      revokedAt: l.revokedAt,
      createdAt: l.createdAt,
    })),
  });
}

// DELETE — revoke a share link (authenticated)
export async function DELETE(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id requis" }, { status: 400 });
  }

  await prisma.shareLink.update({
    where: { id },
    data: { revokedAt: new Date() },
  });

  await logAudit("share.revoke", null, { shareLinkId: id });

  return NextResponse.json({ success: true });
}
