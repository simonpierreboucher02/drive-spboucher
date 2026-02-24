import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

// POST: Restore a soft-deleted vault item
export async function POST(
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

  if (!item.deletedAt) {
    return NextResponse.json(
      { error: "Item is not in trash" },
      { status: 400 }
    );
  }

  const restored = await prisma.vaultItem.update({
    where: { id },
    data: { deletedAt: null },
  });

  await logAudit("vault.item.restore", id);

  return NextResponse.json(restored);
}
