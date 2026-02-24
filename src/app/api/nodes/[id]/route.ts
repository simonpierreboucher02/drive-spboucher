import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { deleteFile } from "@/lib/storage";

// GET single node
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const node = await prisma.node.findUnique({ where: { id } });
  if (!node) {
    return NextResponse.json({ error: "Non trouvé" }, { status: 404 });
  }
  return NextResponse.json(node);
}

// PATCH: rename, favorite, tags
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { name, favorite, tags } = body;

  const node = await prisma.node.findUnique({ where: { id } });
  if (!node) {
    return NextResponse.json({ error: "Non trouvé" }, { status: 404 });
  }

  const data: Record<string, unknown> = {};
  if (name !== undefined) data.name = name.trim();
  if (favorite !== undefined) data.favorite = favorite;
  if (tags !== undefined) data.tags = tags;

  if (data.name) {
    // Check for duplicate name in same parent
    const existing = await prisma.node.findFirst({
      where: {
        parentId: node.parentId,
        name: data.name as string,
        isTrashed: false,
        id: { not: id },
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Un élément avec ce nom existe déjà." },
        { status: 409 }
      );
    }
  }

  const updated = await prisma.node.update({ where: { id }, data });
  await logAudit("node.update", id, data);

  return NextResponse.json(updated);
}

// DELETE: hard delete
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const node = await prisma.node.findUnique({ where: { id } });
  if (!node) {
    return NextResponse.json({ error: "Non trouvé" }, { status: 404 });
  }

  // Recursively delete files from storage
  await deleteNodeRecursive(id);

  await logAudit("node.delete", id, { name: node.name });

  return NextResponse.json({ success: true });
}

async function deleteNodeRecursive(nodeId: string) {
  const children = await prisma.node.findMany({
    where: { parentId: nodeId },
  });

  for (const child of children) {
    await deleteNodeRecursive(child.id);
  }

  const node = await prisma.node.findUnique({ where: { id: nodeId } });
  if (node?.storagePath) {
    await deleteFile(node.storagePath);
  }

  // Delete versions
  const versions = await prisma.fileVersion.findMany({
    where: { nodeId },
  });
  for (const v of versions) {
    await deleteFile(v.storagePath);
  }

  await prisma.fileVersion.deleteMany({ where: { nodeId } });
  await prisma.shareLink.deleteMany({ where: { nodeId } });
  await prisma.node.delete({ where: { id: nodeId } });
}
