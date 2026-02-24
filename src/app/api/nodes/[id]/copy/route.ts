import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import {
  copyFile as copyStorageFile,
  generateStoragePath,
} from "@/lib/storage";
import { getFileExtension } from "@/lib/utils";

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

  const copy = await copyNodeRecursive(node, parentId ?? node.parentId);
  await logAudit("node.copy", id, { copyId: copy.id });

  return NextResponse.json(copy, { status: 201 });
}

async function copyNodeRecursive(
  node: {
    id: string;
    name: string;
    type: string;
    mimeType: string | null;
    size: number;
    storagePath: string | null;
    parentId: string | null;
    favorite: boolean;
    tags: string;
  },
  parentId: string | null
) {
  let newStoragePath: string | null = null;
  if (node.storagePath) {
    const ext = getFileExtension(node.name);
    newStoragePath = generateStoragePath(ext);
    await copyStorageFile(node.storagePath, newStoragePath);
  }

  // Handle name conflict
  let name = node.name;
  const existing = await prisma.node.findFirst({
    where: { parentId, name, isTrashed: false },
  });
  if (existing) {
    const dotIdx = name.lastIndexOf(".");
    if (dotIdx > 0) {
      name = `${name.substring(0, dotIdx)} (copie)${name.substring(dotIdx)}`;
    } else {
      name = `${name} (copie)`;
    }
  }

  const copy = await prisma.node.create({
    data: {
      name,
      type: node.type,
      mimeType: node.mimeType,
      size: node.size,
      storagePath: newStoragePath,
      parentId,
      favorite: false,
      tags: node.tags,
    },
  });

  // Copy children recursively
  if (node.type === "folder") {
    const children = await prisma.node.findMany({
      where: { parentId: node.id, isTrashed: false },
    });
    for (const child of children) {
      await copyNodeRecursive(child, copy.id);
    }
  }

  return copy;
}
