import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parentId = searchParams.get("parentId") || null;
  const includeTrashed = searchParams.get("includeTrashed") === "true";
  const favoriteOnly = searchParams.get("favorite") === "true";
  const sort = searchParams.get("sort") || "name";
  const order = searchParams.get("order") || "asc";

  const where: Record<string, unknown> = {};

  // When fetching favorites, don't filter by parentId
  if (!favoriteOnly) {
    where.parentId = parentId || null;
  }

  if (favoriteOnly) {
    where.favorite = true;
  }

  if (!includeTrashed) {
    where.isTrashed = false;
  }

  const orderBy: Record<string, string> = {};
  if (sort === "name") orderBy.name = order;
  else if (sort === "size") orderBy.size = order;
  else if (sort === "date") orderBy.updatedAt = order;
  else if (sort === "type") orderBy.type = order;
  else orderBy.name = "asc";

  const nodes = await prisma.node.findMany({
    where,
    orderBy: [{ type: "asc" }, orderBy],
    include: {
      nodeLabels: { include: { label: true } },
    },
  });

  return NextResponse.json(nodes);
}
