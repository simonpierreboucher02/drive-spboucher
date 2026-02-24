import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { SignJWT } from "jose";
import bcrypt from "bcryptjs";

const JWT_SECRET = new TextEncoder().encode(
  process.env.APP_JWT_SECRET || "change-this-secret"
);

// GET — public info about a share link (no auth required)
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  const link = await prisma.shareLink.findUnique({
    where: { token },
    include: { node: true },
  });

  if (!link || link.revokedAt) {
    return NextResponse.json(
      { error: "Lien invalide ou révoqué" },
      { status: 404 }
    );
  }

  const expired = link.expiresAt ? new Date() > link.expiresAt : false;

  return NextResponse.json({
    name: link.node.name,
    type: link.node.type,
    size: link.node.size,
    mimeType: link.node.mimeType,
    hasPassword: !!link.passwordHash,
    expired,
  });
}

// POST — verify password for a share link (no auth required)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  const link = await prisma.shareLink.findUnique({
    where: { token },
  });

  if (!link || link.revokedAt) {
    return NextResponse.json(
      { error: "Lien invalide ou révoqué" },
      { status: 404 }
    );
  }

  if (link.expiresAt && new Date() > link.expiresAt) {
    return NextResponse.json({ error: "Lien expiré" }, { status: 410 });
  }

  if (!link.passwordHash) {
    return NextResponse.json({ error: "Pas de mot de passe requis" }, { status: 400 });
  }

  const body = await request.json();
  const { password } = body as { password: string };

  if (!password) {
    return NextResponse.json({ error: "Mot de passe requis" }, { status: 400 });
  }

  const valid = await bcrypt.compare(password, link.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: "Mot de passe incorrect" }, { status: 403 });
  }

  // Generate a temporary JWT for download access (1 hour)
  const sessionToken = await new SignJWT({ shareToken: token })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("1h")
    .setIssuedAt()
    .sign(JWT_SECRET);

  return NextResponse.json({ ok: true, sessionToken });
}
