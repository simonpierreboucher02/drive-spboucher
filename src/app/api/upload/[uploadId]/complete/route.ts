import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  assembleChunks,
  generateStoragePath,
  getFileSize,
  ensureStorageDir,
} from "@/lib/storage";
import { logAudit } from "@/lib/audit";
import { getFileExtension } from "@/lib/utils";
import { queueIndexJob } from "@/lib/indexing";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ uploadId: string }> }
) {
  const { uploadId } = await params;

  const session = await prisma.uploadSession.findUnique({
    where: { id: uploadId },
  });

  if (!session) {
    return NextResponse.json(
      { error: "Session d'upload non trouvée." },
      { status: 404 }
    );
  }

  if (session.status !== "pending") {
    return NextResponse.json(
      { error: "Upload déjà terminé." },
      { status: 400 }
    );
  }

  await ensureStorageDir();
  const ext = getFileExtension(session.fileName);
  const storagePath = generateStoragePath(ext);

  await assembleChunks(uploadId, session.totalChunks, storagePath);

  const actualSize = await getFileSize(storagePath);

  // Check if file with same name exists in parent - if so, create a version
  const existingFile = await prisma.node.findFirst({
    where: {
      parentId: session.parentId,
      name: session.fileName,
      type: "file",
      isTrashed: false,
    },
  });

  let node;

  if (existingFile) {
    // Archive old version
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

    // Update node with new file
    node = await prisma.node.update({
      where: { id: existingFile.id },
      data: {
        storagePath,
        size: actualSize,
        mimeType: session.mimeType,
      },
    });
  } else {
    // Create new node
    node = await prisma.node.create({
      data: {
        name: session.fileName,
        type: "file",
        mimeType: session.mimeType,
        size: actualSize,
        storagePath,
        parentId: session.parentId,
      },
    });
  }

  await prisma.uploadSession.update({
    where: { id: uploadId },
    data: { status: "completed", storagePath },
  });

  await logAudit("file.upload", node.id, {
    name: session.fileName,
    size: actualSize,
  });

  queueIndexJob(node.id).catch(() => {});

  return NextResponse.json(node);
}
