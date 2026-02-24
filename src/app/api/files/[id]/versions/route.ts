import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const node = await prisma.node.findUnique({ where: { id } });
  if (!node || node.type !== "file") {
    return NextResponse.json({ error: "Fichier non trouvé" }, { status: 404 });
  }

  const versions = await prisma.fileVersion.findMany({
    where: { nodeId: id },
    orderBy: { versionNumber: "desc" },
  });

  return NextResponse.json(versions);
}
