import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const node = await prisma.node.findUnique({ where: { id } });
  if (!node) {
    return NextResponse.json({ error: "Non trouvé" }, { status: 404 });
  }

  await prisma.node.update({
    where: { id },
    data: { isTrashed: true, trashedAt: new Date() },
  });

  // Also trash all children recursively
  await trashChildren(id);

  await logAudit("node.trash", id, { name: node.name });
  return NextResponse.json({ success: true });
}

async function trashChildren(parentId: string) {
  const children = await prisma.node.findMany({
    where: { parentId, isTrashed: false },
  });
  for (const child of children) {
    await prisma.node.update({
      where: { id: child.id },
      data: { isTrashed: true, trashedAt: new Date() },
    });
    if (child.type === "folder") {
      await trashChildren(child.id);
    }
  }
}
