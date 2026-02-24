import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

const DEFAULT_CHUNK_SIZE = 50 * 1024 * 1024; // 50MB

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { fileName, mimeType, totalSize, parentId, chunkSize } = body;

  if (!fileName || !totalSize) {
    return NextResponse.json(
      { error: "fileName et totalSize requis." },
      { status: 400 }
    );
  }

  const actualChunkSize = chunkSize || DEFAULT_CHUNK_SIZE;
  const totalChunks = Math.ceil(totalSize / actualChunkSize);

  const session = await prisma.uploadSession.create({
    data: {
      fileName,
      mimeType: mimeType || "application/octet-stream",
      totalSize,
      chunkSize: actualChunkSize,
      totalChunks,
      parentId: parentId || null,
      status: "pending",
    },
  });

  return NextResponse.json({
    uploadId: session.id,
    chunkSize: actualChunkSize,
    totalChunks,
  });
}
