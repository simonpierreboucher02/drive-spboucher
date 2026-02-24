import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

// GET: List all non-deleted vault items
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const folderId = searchParams.get("folderId");
  const type = searchParams.get("type");
  const favorite = searchParams.get("favorite");

  const where: Record<string, unknown> = {
    deletedAt: null,
  };

  if (folderId !== null && folderId !== undefined) {
    where.folderId = folderId === "null" ? null : folderId;
  }

  if (type) {
    where.type = type;
  }

  if (favorite === "true") {
    where.favorite = true;
  }

  const items = await prisma.vaultItem.findMany({
    where,
    select: {
      id: true,
      type: true,
      folderId: true,
      titleCiphertext: true,
      titleIv: true,
      wrappedItemKey: true,
      favorite: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json(items);
}

// POST: Create a new vault item
export async function POST(request: NextRequest) {
  const body = await request.json();
  const {
    type,
    folderId,
    titleCiphertext,
    titleIv,
    ciphertext,
    iv,
    wrappedItemKey,
    favorite,
  } = body;

  if (!titleCiphertext || !titleIv || !ciphertext || !iv || !wrappedItemKey) {
    return NextResponse.json(
      { error: "Missing required encrypted fields" },
      { status: 400 }
    );
  }

  const item = await prisma.vaultItem.create({
    data: {
      type: type || "login",
      folderId: folderId || null,
      titleCiphertext,
      titleIv,
      ciphertext,
      iv,
      wrappedItemKey,
      favorite: favorite ?? false,
    },
  });

  await logAudit("vault.item.create", item.id, { type: item.type });

  return NextResponse.json(item, { status: 201 });
}
