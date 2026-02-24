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
    data: { isTrashed: false, trashedAt: null },
  });

  // Restore children recursively
  await restoreChildren(id);

  await logAudit("node.restore", id, { name: node.name });
  return NextResponse.json({ success: true });
}

async function restoreChildren(parentId: string) {
  const children = await prisma.node.findMany({
    where: { parentId, isTrashed: true },
  });
  for (const child of children) {
    await prisma.node.update({
      where: { id: child.id },
      data: { isTrashed: false, trashedAt: null },
    });
    if (child.type === "folder") {
      await restoreChildren(child.id);
    }
  }
}
