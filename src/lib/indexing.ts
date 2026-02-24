import { prisma } from "./db";
import { isExtractable } from "./extractor";

export async function queueIndexJob(nodeId: string): Promise<void> {
  const node = await prisma.node.findUnique({
    where: { id: nodeId },
    include: { searchMeta: true },
  });

  if (!node || node.type !== "file" || !node.storagePath) return;
  if (!isExtractable(node.name, node.mimeType, node.size)) return;

  // Skip if already indexed with same version
  if (node.searchMeta && node.searchMeta.versionHash === node.storagePath) {
    return;
  }

  // Cancel any existing queued/processing jobs for this node
  await prisma.indexJob.updateMany({
    where: {
      nodeId,
      status: { in: ["queued", "processing"] },
    },
    data: { status: "failed", errorMessage: "Superseded by new job" },
  });

  // Create new job
  await prisma.indexJob.create({
    data: { nodeId },
  });
}
