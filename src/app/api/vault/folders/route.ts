import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

// GET: List all vault folders
export async function GET() {
  const folders = await prisma.vaultFolder.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return NextResponse.json(folders);
}

// POST: Create a new vault folder
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { nameCiphertext, nameIv, wrappedKey, parentId, sortOrder } = body;

  if (!nameCiphertext || !nameIv || !wrappedKey) {
    return NextResponse.json(
      { error: "Missing required fields: nameCiphertext, nameIv, wrappedKey" },
      { status: 400 }
    );
  }

  // Validate parentId if provided
  if (parentId) {
    const parent = await prisma.vaultFolder.findUnique({
      where: { id: parentId },
    });
    if (!parent) {
      return NextResponse.json(
        { error: "Parent folder not found" },
        { status: 404 }
      );
    }
  }

  const folder = await prisma.vaultFolder.create({
    data: {
      nameCiphertext,
      nameIv,
      wrappedKey,
      parentId: parentId || null,
      sortOrder: sortOrder ?? 0,
    },
  });

  await logAudit("vault.folder.create", folder.id);

  return NextResponse.json(folder, { status: 201 });
}
