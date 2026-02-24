import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

// DELETE: Permanently delete a vault item and its history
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

  // Delete history entries first (cascading), then the item
  await prisma.vaultItemHistory.deleteMany({
    where: { itemId: id },
  });

  await prisma.vaultItem.delete({
    where: { id },
  });

  await logAudit("vault.item.permanent_delete", id);

  return NextResponse.json({ success: true });
}
