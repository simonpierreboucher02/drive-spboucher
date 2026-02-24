import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");
  const labelsParam = searchParams.get("labels");

  const where: Record<string, unknown> = { isTrashed: false };

  if (q && q.trim().length > 0) {
    where.OR = [
      { name: { contains: q } },
      { tags: { contains: q } },
    ];
  }

  if (labelsParam) {
    const labelIds = labelsParam.split(",").filter(Boolean);
    if (labelIds.length > 0) {
      where.nodeLabels = {
        some: { labelId: { in: labelIds } },
      };
    }
  }

  // If no query and no labels, return empty (unless used for "all" listing)
  if (!q && !labelsParam) {
    const nodes = await prisma.node.findMany({
      where: { isTrashed: false },
      orderBy: { updatedAt: "desc" },
      take: 50,
      include: { nodeLabels: { include: { label: true } } },
    });
    return NextResponse.json(nodes);
  }

  const nodes = await prisma.node.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: 50,
    include: { nodeLabels: { include: { label: true } } },
  });

  return NextResponse.json(nodes);
}
