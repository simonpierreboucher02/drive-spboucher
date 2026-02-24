import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, parentId } = body;

  if (!name || !name.trim()) {
    return NextResponse.json(
      { error: "Le nom du dossier est requis." },
      { status: 400 }
    );
  }

  // Check for duplicate name in parent
  const existing = await prisma.node.findFirst({
    where: {
      parentId: parentId || null,
      name: name.trim(),
      isTrashed: false,
    },
  });

  if (existing) {
    return NextResponse.json(
      { error: "Un élément avec ce nom existe déjà." },
      { status: 409 }
    );
  }

  const node = await prisma.node.create({
    data: {
      name: name.trim(),
      type: "folder",
      parentId: parentId || null,
    },
  });

  await logAudit("folder.create", node.id, { name: node.name });

  return NextResponse.json(node, { status: 201 });
}
