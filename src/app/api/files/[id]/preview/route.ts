import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAbsoluteStoragePath } from "@/lib/storage";
import fs from "fs/promises";
import { existsSync, createReadStream, statSync } from "fs";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const node = await prisma.node.findUnique({ where: { id } });

  if (!node || node.type !== "file" || !node.storagePath) {
    return NextResponse.json({ error: "Fichier non trouvé" }, { status: 404 });
  }

  const absPath = getAbsoluteStoragePath(node.storagePath);

  if (!existsSync(absPath)) {
    return NextResponse.json(
      { error: "Fichier non trouvé sur le disque" },
      { status: 404 }
    );
  }

  const stat = statSync(absPath);
  const range = request.headers.get("range");

  // Support Range requests for video/audio streaming
  if (range) {
    const parts = range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
    const chunkSize = end - start + 1;

    const stream = createReadStream(absPath, { start, end });
    const readable = new ReadableStream({
      start(controller) {
        stream.on("data", (chunk: string | Buffer) => {
          if (typeof chunk === "string") {
            controller.enqueue(new TextEncoder().encode(chunk));
          } else {
            controller.enqueue(new Uint8Array(chunk));
          }
        });
        stream.on("end", () => controller.close());
        stream.on("error", (err) => controller.error(err));
      },
    });

    return new NextResponse(readable, {
      status: 206,
      headers: {
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Accept-Ranges": "bytes",
        "Content-Length": chunkSize.toString(),
        "Content-Type": node.mimeType || "application/octet-stream",
      },
    });
  }

  const buffer = await fs.readFile(absPath);
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": node.mimeType || "application/octet-stream",
      "Content-Length": stat.size.toString(),
      "Accept-Ranges": "bytes",
      "Content-Disposition": `inline; filename="${encodeURIComponent(node.name)}"`,
    },
  });
}
