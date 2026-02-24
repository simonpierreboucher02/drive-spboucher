import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parentId = searchParams.get("parentId") || null;

  const folders = await prisma.node.findMany({
    where: {
      parentId: parentId || null,
      type: "folder",
      isTrashed: false,
    },
    select: {
      id: true,
      name: true,
      parentId: true,
      favorite: true,
      _count: {
        select: {
          children: {
            where: { type: "folder", isTrashed: false },
          },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  const result = folders.map((f) => ({
    id: f.id,
    name: f.name,
    parentId: f.parentId,
    favorite: f.favorite,
    childCount: f._count.children,
  }));

  return NextResponse.json(result);
}
