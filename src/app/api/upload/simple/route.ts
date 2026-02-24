import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  writeFile,
  generateStoragePath,
  ensureStorageDir,
} from "@/lib/storage";
import { logAudit } from "@/lib/audit";
import { getFileExtension } from "@/lib/utils";
import { queueIndexJob } from "@/lib/indexing";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const parentId = formData.get("parentId") as string | null;

  if (!file) {
    return NextResponse.json(
      { error: "Fichier requis." },
      { status: 400 }
    );
  }

  await ensureStorageDir();

  const ext = getFileExtension(file.name);
  const storagePath = generateStoragePath(ext);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(storagePath, buffer);

  // Check if file with same name exists
  const existingFile = await prisma.node.findFirst({
    where: {
      parentId: parentId || null,
      name: file.name,
      type: "file",
      isTrashed: false,
    },
  });

  let node;

  if (existingFile) {
    const lastVersion = await prisma.fileVersion.findFirst({
      where: { nodeId: existingFile.id },
      orderBy: { versionNumber: "desc" },
    });
    const versionNumber = (lastVersion?.versionNumber || 0) + 1;

    if (existingFile.storagePath) {
      await prisma.fileVersion.create({
        data: {
          nodeId: existingFile.id,
          versionNumber,
          storagePath: existingFile.storagePath,
          size: existingFile.size,
        },
      });
    }

    node = await prisma.node.update({
      where: { id: existingFile.id },
      data: {
        storagePath,
        size: buffer.length,
        mimeType: file.type || "application/octet-stream",
      },
    });
  } else {
    node = await prisma.node.create({
      data: {
        name: file.name,
        type: "file",
        mimeType: file.type || "application/octet-stream",
        size: buffer.length,
        storagePath,
        parentId: parentId || null,
      },
    });
  }

  await logAudit("file.upload", node.id, {
    name: file.name,
    size: buffer.length,
  });

  queueIndexJob(node.id).catch(() => {});

  return NextResponse.json(node);
}
