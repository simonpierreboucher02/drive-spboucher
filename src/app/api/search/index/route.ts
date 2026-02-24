import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { queueIndexJob } from "@/lib/indexing";
import { isExtractable } from "@/lib/extractor";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const nodeId = searchParams.get("nodeId");
  const stats = searchParams.get("stats");

  if (stats === "true") {
    const [indexed, totalChunks, pending, failed, totalFiles] = await Promise.all([
      prisma.nodeSearchMeta.count(),
      prisma.textChunk.count(),
      prisma.indexJob.count({ where: { status: { in: ["queued", "processing"] } } }),
      prisma.indexJob.count({ where: { status: "failed" } }),
      prisma.node.count({ where: { type: "file", isTrashed: false } }),
    ]);

    return NextResponse.json({
      indexed,
      totalChunks,
      pending,
      failed,
      totalFiles,
    });
  }

  if (nodeId) {
    const [job, meta] = await Promise.all([
      prisma.indexJob.findFirst({
        where: { nodeId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.nodeSearchMeta.findUnique({
        where: { nodeId },
      }),
    ]);

    return NextResponse.json({ job, meta });
  }

  return NextResponse.json({ error: "Paramètre nodeId ou stats requis." }, { status: 400 });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { nodeId, all } = body;

  if (nodeId) {
    await queueIndexJob(nodeId);
    return NextResponse.json({ queued: 1, skipped: 0 });
  }

  if (all) {
    const files = await prisma.node.findMany({
      where: { type: "file", isTrashed: false },
      select: { id: true, name: true, mimeType: true, size: true, storagePath: true },
    });

    let queued = 0;
    let skipped = 0;

    for (const file of files) {
      if (!file.storagePath || !isExtractable(file.name, file.mimeType, file.size)) {
        skipped++;
        continue;
      }

      try {
        await queueIndexJob(file.id);
        queued++;
      } catch {
        skipped++;
      }
    }

    return NextResponse.json({ queued, skipped });
  }

  return NextResponse.json({ error: "nodeId ou all requis." }, { status: 400 });
}
