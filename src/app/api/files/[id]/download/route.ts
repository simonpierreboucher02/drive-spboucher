import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAbsoluteStoragePath } from "@/lib/storage";
import fs from "fs";
import { Readable } from "stream";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const node = await prisma.node.findUnique({ where: { id } });

  if (!node || node.type !== "file" || !node.storagePath) {
    return NextResponse.json({ error: "Fichier non trouvé" }, { status: 404 });
  }

  const absPath = getAbsoluteStoragePath(node.storagePath);
  const stat = fs.statSync(absPath);
  const stream = fs.createReadStream(absPath);

  const webStream = Readable.toWeb(stream) as ReadableStream;

  return new NextResponse(webStream, {
    headers: {
      "Content-Type": node.mimeType || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(node.name)}"`,
      "Content-Length": stat.size.toString(),
    },
  });
}
