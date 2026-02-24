import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { parentId } = body;

  const node = await prisma.node.findUnique({ where: { id } });
  if (!node) {
    return NextResponse.json({ error: "Non trouvé" }, { status: 404 });
  }

  // Prevent moving into itself or its descendants
  if (parentId === id) {
    return NextResponse.json(
      { error: "Impossible de déplacer un dossier dans lui-même." },
      { status: 400 }
    );
  }

  if (parentId) {
    const isDescendant = await checkIsDescendant(id, parentId);
    if (isDescendant) {
      return NextResponse.json(
        { error: "Impossible de déplacer dans un sous-dossier." },
        { status: 400 }
      );
    }
  }

  // Check for name conflict
  const existing = await prisma.node.findFirst({
    where: {
      parentId: parentId || null,
      name: node.name,
      isTrashed: false,
      id: { not: id },
    },
  });

  let newName = node.name;
  if (existing) {
    newName = generateUniqueName(node.name);
  }

  const updated = await prisma.node.update({
    where: { id },
    data: { parentId: parentId || null, name: newName },
  });

  await logAudit("node.move", id, { parentId });
  return NextResponse.json(updated);
}

async function checkIsDescendant(
  parentId: string,
  targetId: string
): Promise<boolean> {
  let current = await prisma.node.findUnique({ where: { id: targetId } });
  while (current) {
    if (current.id === parentId) return true;
    if (!current.parentId) break;
    current = await prisma.node.findUnique({
      where: { id: current.parentId },
    });
  }
  return false;
}

function generateUniqueName(name: string): string {
  const dotIdx = name.lastIndexOf(".");
  if (dotIdx > 0) {
    const base = name.substring(0, dotIdx);
    const ext = name.substring(dotIdx);
    return `${base} (1)${ext}`;
  }
  return `${name} (1)`;
}
