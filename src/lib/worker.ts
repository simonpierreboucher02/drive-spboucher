import { prisma } from "./db";
import { extractText } from "./extractor";
import { chunkText } from "./chunker";
import { embedText, vectorToBuffer } from "./embedder";
import { getFileExtension, isCodeFile } from "./utils";

const MODEL_NAME = "all-MiniLM-L6-v2";
const MAX_RETRIES = 3;
let isProcessing = false;

async function processNextJob(): Promise<void> {
  if (isProcessing) return;
  isProcessing = true;

  try {
    // Find next queued job
    const job = await prisma.indexJob.findFirst({
      where: { status: "queued" },
      orderBy: { createdAt: "asc" },
    });

    if (!job) return;

    // Lock the job
    await prisma.indexJob.update({
      where: { id: job.id },
      data: { status: "processing", progress: 0 },
    });

    const node = await prisma.node.findUnique({
      where: { id: job.nodeId },
    });

    if (!node || node.isTrashed || !node.storagePath || node.type !== "file") {
      await prisma.indexJob.update({
        where: { id: job.id },
        data: { status: "done", progress: 100 },
      });
      return;
    }

    // Check idempotence
    const existingMeta = await prisma.nodeSearchMeta.findUnique({
      where: { nodeId: node.id },
    });
    if (existingMeta && existingMeta.versionHash === node.storagePath) {
      await prisma.indexJob.update({
        where: { id: job.id },
        data: { status: "done", progress: 100 },
      });
      return;
    }

    // Extract text
    const extraction = await extractText(node.storagePath, node.mimeType, node.name);
    await prisma.indexJob.update({
      where: { id: job.id },
      data: { progress: 20 },
    });

    if (!extraction.fullText.trim()) {
      // Nothing to index
      await prisma.nodeSearchMeta.upsert({
        where: { nodeId: node.id },
        create: {
          nodeId: node.id,
          versionHash: node.storagePath,
          charCount: 0,
          chunkCount: 0,
          model: MODEL_NAME,
          warnings: extraction.warnings.join("; ") || null,
        },
        update: {
          versionHash: node.storagePath,
          charCount: 0,
          chunkCount: 0,
          model: MODEL_NAME,
          indexedAt: new Date(),
          warnings: extraction.warnings.join("; ") || null,
        },
      });
      await prisma.indexJob.update({
        where: { id: job.id },
        data: { status: "done", progress: 100 },
      });
      return;
    }

    // Chunk text
    const ext = getFileExtension(node.name).toLowerCase();
    const chunks = chunkText(extraction, undefined, isCodeFile(ext));
    await prisma.indexJob.update({
      where: { id: job.id },
      data: { progress: 30 },
    });

    // Delete old chunks (cascade deletes embeddings)
    await prisma.textChunk.deleteMany({
      where: { nodeId: node.id },
    });

    // Process each chunk
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];

      const textChunk = await prisma.textChunk.create({
        data: {
          nodeId: node.id,
          versionHash: node.storagePath,
          chunkIndex: chunk.chunkIndex,
          text: chunk.text,
          textHash: chunk.textHash,
          pageStart: chunk.pageStart,
          pageEnd: chunk.pageEnd,
          lineStart: chunk.lineStart,
          lineEnd: chunk.lineEnd,
          sheetName: chunk.sheetName,
          charCount: chunk.charCount,
        },
      });

      const vector = await embedText(chunk.text);

      await prisma.chunkEmbedding.create({
        data: {
          chunkId: textChunk.id,
          model: MODEL_NAME,
          dims: vector.length,
          vector: vectorToBuffer(vector),
        },
      });

      // Update progress: 30% to 100%
      const progress = 30 + Math.round(((i + 1) / chunks.length) * 70);
      await prisma.indexJob.update({
        where: { id: job.id },
        data: { progress },
      });
    }

    // Upsert search meta
    await prisma.nodeSearchMeta.upsert({
      where: { nodeId: node.id },
      create: {
        nodeId: node.id,
        versionHash: node.storagePath,
        charCount: extraction.charCount,
        chunkCount: chunks.length,
        model: MODEL_NAME,
        warnings: extraction.warnings.join("; ") || null,
      },
      update: {
        versionHash: node.storagePath,
        charCount: extraction.charCount,
        chunkCount: chunks.length,
        model: MODEL_NAME,
        indexedAt: new Date(),
        warnings: extraction.warnings.join("; ") || null,
      },
    });

    await prisma.indexJob.update({
      where: { id: job.id },
      data: { status: "done", progress: 100 },
    });

    console.log(`[worker] Indexed ${node.name}: ${chunks.length} chunks`);
  } catch (error) {
    // Handle retry
    const failedJob = await prisma.indexJob.findFirst({
      where: { status: "processing" },
      orderBy: { updatedAt: "desc" },
    });

    if (failedJob) {
      const newRetry = failedJob.retryCount + 1;
      const errorMsg = error instanceof Error ? error.message : String(error);

      if (newRetry >= MAX_RETRIES) {
        await prisma.indexJob.update({
          where: { id: failedJob.id },
          data: {
            status: "failed",
            errorMessage: errorMsg,
            retryCount: newRetry,
          },
        });
        console.error(`[worker] Failed permanently: ${errorMsg}`);
      } else {
        await prisma.indexJob.update({
          where: { id: failedJob.id },
          data: {
            status: "queued",
            errorMessage: errorMsg,
            retryCount: newRetry,
          },
        });
        console.warn(`[worker] Retry ${newRetry}/${MAX_RETRIES}: ${errorMsg}`);
      }
    }
  } finally {
    isProcessing = false;
  }
}

export function startIndexWorker(): void {
  console.log("[worker] Index worker started (interval: 5s)");
  setInterval(processNextJob, 5000);
}
