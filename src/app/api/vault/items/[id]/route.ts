import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

// GET: Full item including ciphertext, iv, wrappedItemKey
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const item = await prisma.vaultItem.findUnique({
    where: { id },
  });

  if (!item) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }

  return NextResponse.json(item);
}

// PATCH: Update item (save old data to VaultItemHistory first)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const existing = await prisma.vaultItem.findUnique({
    where: { id },
  });

  if (!existing) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }

  // Save current state to history before updating
  await prisma.vaultItemHistory.create({
    data: {
      itemId: id,
      ciphertext: existing.ciphertext,
      iv: existing.iv,
      wrappedItemKey: existing.wrappedItemKey,
    },
  });

  // Build update data from provided fields
  const data: Record<string, unknown> = {};
  if (body.type !== undefined) data.type = body.type;
  if (body.folderId !== undefined) data.folderId = body.folderId;
  if (body.titleCiphertext !== undefined) data.titleCiphertext = body.titleCiphertext;
  if (body.titleIv !== undefined) data.titleIv = body.titleIv;
  if (body.ciphertext !== undefined) data.ciphertext = body.ciphertext;
  if (body.iv !== undefined) data.iv = body.iv;
  if (body.wrappedItemKey !== undefined) data.wrappedItemKey = body.wrappedItemKey;
  if (body.favorite !== undefined) data.favorite = body.favorite;

  const updated = await prisma.vaultItem.update({
    where: { id },
    data,
  });

  await logAudit("vault.item.update", id, { fields: Object.keys(data) });

  return NextResponse.json(updated);
}

// DELETE: Soft delete (set deletedAt)
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const item = await prisma.vaultItem.findUnique({
    where: { id },
  });

  if (!item) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }

  const updated = await prisma.vaultItem.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  await logAudit("vault.item.trash", id);

  return NextResponse.json(updated);
}
