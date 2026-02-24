import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

// PATCH: Update a vault folder
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const folder = await prisma.vaultFolder.findUnique({
    where: { id },
  });

  if (!folder) {
    return NextResponse.json({ error: "Folder not found" }, { status: 404 });
  }

  const data: Record<string, unknown> = {};
  if (body.nameCiphertext !== undefined) data.nameCiphertext = body.nameCiphertext;
  if (body.nameIv !== undefined) data.nameIv = body.nameIv;
  if (body.wrappedKey !== undefined) data.wrappedKey = body.wrappedKey;
  if (body.parentId !== undefined) data.parentId = body.parentId;
  if (body.sortOrder !== undefined) data.sortOrder = body.sortOrder;

  // Prevent moving a folder into itself
  if (data.parentId === id) {
    return NextResponse.json(
      { error: "Cannot move folder into itself" },
      { status: 400 }
    );
  }

  const updated = await prisma.vaultFolder.update({
    where: { id },
    data,
  });

  await logAudit("vault.folder.update", id, { fields: Object.keys(data) });

  return NextResponse.json(updated);
}

// DELETE: Delete a vault folder, set folderId=null on items in that folder
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const folder = await prisma.vaultFolder.findUnique({
    where: { id },
  });

  if (!folder) {
    return NextResponse.json({ error: "Folder not found" }, { status: 404 });
  }

  // Move items out of the folder (set folderId to null)
  await prisma.vaultItem.updateMany({
    where: { folderId: id },
    data: { folderId: null },
  });

  // Move child folders to parent (or root)
  await prisma.vaultFolder.updateMany({
    where: { parentId: id },
    data: { parentId: folder.parentId },
  });

  // Delete the folder
  await prisma.vaultFolder.delete({
    where: { id },
  });

  await logAudit("vault.folder.delete", id);

  return NextResponse.json({ success: true });
}
