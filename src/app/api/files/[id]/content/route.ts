import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { readFile, writeFile, generateStoragePath } from "@/lib/storage";
import { logAudit } from "@/lib/audit";
import { getFileExtension } from "@/lib/utils";
import { queueIndexJob } from "@/lib/indexing";

const MAX_SIZE = 5 * 1024 * 1024; // 5MB

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const node = await prisma.node.findUnique({ where: { id } });

  if (!node || node.type !== "file" || !node.storagePath) {
    return NextResponse.json({ error: "Fichier non trouvé" }, { status: 404 });
  }

  // Allow override with ?force=true
  const force = request.nextUrl.searchParams.get("force") === "true";
  if (!force && node.size > MAX_SIZE) {
    return NextResponse.json(
      { error: "Fichier trop volumineux", size: node.size, limit: MAX_SIZE },
      { status: 413 }
    );
  }

  const buffer = await readFile(node.storagePath);
  return new NextResponse(buffer.toString("utf-8"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const node = await prisma.node.findUnique({ where: { id } });

  if (!node || node.type !== "file" || !node.storagePath) {
    return NextResponse.json({ error: "Fichier non trouvé" }, { status: 404 });
  }

  const content = await request.text();
  const buffer = Buffer.from(content, "utf-8");

  // Create version of current file before overwriting
  const lastVersion = await prisma.fileVersion.findFirst({
    where: { nodeId: id },
    orderBy: { versionNumber: "desc" },
  });
  const versionNumber = (lastVersion?.versionNumber || 0) + 1;

  await prisma.fileVersion.create({
    data: {
      nodeId: id,
      versionNumber,
      storagePath: node.storagePath,
      size: node.size,
    },
  });

  // Write new content
  const ext = getFileExtension(node.name);
  const newPath = generateStoragePath(ext);
  await writeFile(newPath, buffer);

  // Update node
  await prisma.node.update({
    where: { id },
    data: {
      storagePath: newPath,
      size: buffer.length,
    },
  });

  await logAudit("file.edit", id, { name: node.name, size: buffer.length });

  queueIndexJob(id).catch(() => {});

  return NextResponse.json({ success: true, size: buffer.length });
}
