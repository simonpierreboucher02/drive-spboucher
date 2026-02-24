import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; versionId: string }> }
) {
  const { id, versionId } = await params;

  const node = await prisma.node.findUnique({ where: { id } });
  if (!node || node.type !== "file") {
    return NextResponse.json({ error: "Fichier non trouvé" }, { status: 404 });
  }

  const version = await prisma.fileVersion.findUnique({
    where: { id: versionId },
  });
  if (!version || version.nodeId !== id) {
    return NextResponse.json({ error: "Version non trouvée" }, { status: 404 });
  }

  // Archive current as new version
  if (node.storagePath) {
    const lastVersion = await prisma.fileVersion.findFirst({
      where: { nodeId: id },
      orderBy: { versionNumber: "desc" },
    });
    const newVersionNumber = (lastVersion?.versionNumber || 0) + 1;

    await prisma.fileVersion.create({
      data: {
        nodeId: id,
        versionNumber: newVersionNumber,
        storagePath: node.storagePath,
        size: node.size,
      },
    });
  }

  // Restore selected version
  const updated = await prisma.node.update({
    where: { id },
    data: {
      storagePath: version.storagePath,
      size: version.size,
    },
  });

  await logAudit("version.restore", id, { versionId });

  return NextResponse.json(updated);
}
