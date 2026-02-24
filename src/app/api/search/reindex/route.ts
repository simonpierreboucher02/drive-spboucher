import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { nodeId } = body;

  if (!nodeId) {
    return NextResponse.json(
      { error: "nodeId requis." },
      { status: 400 }
    );
  }

  const node = await prisma.node.findUnique({ where: { id: nodeId } });
  if (!node || node.type !== "file") {
    return NextResponse.json(
      { error: "Fichier non trouvé." },
      { status: 404 }
    );
  }

  // Delete existing chunks (cascade deletes embeddings)
  await prisma.textChunk.deleteMany({ where: { nodeId } });

  // Delete existing search meta
  await prisma.nodeSearchMeta.deleteMany({ where: { nodeId } });

  // Cancel existing jobs
  await prisma.indexJob.updateMany({
    where: { nodeId, status: { in: ["queued", "processing"] } },
    data: { status: "failed", errorMessage: "Superseded by reindex" },
  });

  // Create new job
  await prisma.indexJob.create({
    data: { nodeId },
  });

  return NextResponse.json({ success: true });
}
