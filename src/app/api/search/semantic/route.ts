import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { embedText, cosineSimilarity, bufferToVector } from "@/lib/embedder";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");
  const topK = parseInt(searchParams.get("topK") || "20", 10);
  const minScore = parseFloat(searchParams.get("minScore") || "0.3");
  const typesParam = searchParams.get("types");
  const labelsParam = searchParams.get("labels");
  const folderId = searchParams.get("folderId");

  if (!q || !q.trim()) {
    return NextResponse.json(
      { error: "Le paramètre q est requis." },
      { status: 400 }
    );
  }

  const start = Date.now();

  // Embed the query
  const queryVector = await embedText(q);

  // Build filter for chunks
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const nodeWhere: any = { isTrashed: false };

  if (typesParam) {
    const types = typesParam.split(",").map((t) => t.trim().toLowerCase());
    const mimeConditions = types.map((t) => {
      if (t === "pdf") return "application/pdf";
      if (t === "docx") return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      if (t === "xlsx") return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
      return t;
    });
    nodeWhere.mimeType = { in: mimeConditions };
  }

  if (labelsParam) {
    const labelIds = labelsParam.split(",").filter(Boolean);
    if (labelIds.length > 0) {
      nodeWhere.nodeLabels = { some: { labelId: { in: labelIds } } };
    }
  }

  if (folderId) {
    nodeWhere.parentId = folderId;
  }

  // Get all embeddings with their chunks and nodes
  const embeddings = await prisma.chunkEmbedding.findMany({
    where: {
      chunk: {
        node: nodeWhere,
      },
    },
    include: {
      chunk: {
        include: {
          node: {
            include: {
              nodeLabels: { include: { label: true } },
            },
          },
        },
      },
    },
  });

  // Compute similarities (filter out embeddings with missing node or vector)
  const scored = embeddings
    .filter((emb) => emb.vector && emb.chunk?.node)
    .map((emb) => {
      const vector = bufferToVector(Buffer.from(emb.vector));
      const score = cosineSimilarity(queryVector, vector);
      return { emb, score };
    })
    .filter(({ score }) => score >= minScore)
    .sort((a, b) => b.score - a.score);

  // Group by nodeId, keep best chunk per node
  const seenNodes = new Map<string, (typeof scored)[0]>();
  for (const item of scored) {
    const nodeId = item.emb.chunk.nodeId;
    if (!seenNodes.has(nodeId)) {
      seenNodes.set(nodeId, item);
    }
  }

  // Take topK
  const topResults = Array.from(seenNodes.values()).slice(0, topK);

  const results = topResults.map(({ emb, score }) => {
    const chunk = emb.chunk;
    const node = chunk.node;
    const snippet = chunk.text.length > 200
      ? chunk.text.substring(0, 200) + "..."
      : chunk.text;

    return {
      nodeId: node.id,
      name: node.name,
      mimeType: node.mimeType,
      size: node.size,
      score: Math.round(score * 1000) / 1000,
      snippet,
      chunkId: chunk.id,
      pageStart: chunk.pageStart,
      pageEnd: chunk.pageEnd,
      lineStart: chunk.lineStart,
      lineEnd: chunk.lineEnd,
      sheetName: chunk.sheetName,
      labels: node.nodeLabels.map((nl) => ({
        id: nl.label.id,
        name: nl.label.name,
        color: nl.label.color,
      })),
      updatedAt: node.updatedAt,
    };
  });

  return NextResponse.json({
    results,
    totalChunksScanned: embeddings.length,
    timingMs: Date.now() - start,
  });
}
