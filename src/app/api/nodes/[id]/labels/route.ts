import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const nodeLabels = await prisma.nodeLabel.findMany({
    where: { nodeId: id },
    include: { label: true },
  });
  return NextResponse.json(nodeLabels.map((nl) => nl.label));
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { labelIds } = body;

  if (!Array.isArray(labelIds)) {
    return NextResponse.json(
      { error: "labelIds doit être un tableau." },
      { status: 400 }
    );
  }

  // Replace all labels atomically
  const updated = await prisma.$transaction(async (tx) => {
    await tx.nodeLabel.deleteMany({ where: { nodeId: id } });

    for (const labelId of labelIds) {
      await tx.nodeLabel.create({
        data: { nodeId: id, labelId },
      });
    }

    return tx.nodeLabel.findMany({
      where: { nodeId: id },
      include: { label: true },
    });
  });

  return NextResponse.json(updated.map((nl) => nl.label));
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { labelId } = body;

  if (!labelId) {
    return NextResponse.json(
      { error: "labelId requis." },
      { status: 400 }
    );
  }

  const existing = await prisma.nodeLabel.findUnique({
    where: { nodeId_labelId: { nodeId: id, labelId } },
  });

  if (existing) {
    return NextResponse.json({ message: "Déjà assigné." });
  }

  await prisma.nodeLabel.create({
    data: { nodeId: id, labelId },
  });

  return NextResponse.json({ success: true }, { status: 201 });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { labelId } = body;

  if (!labelId) {
    return NextResponse.json(
      { error: "labelId requis." },
      { status: 400 }
    );
  }

  await prisma.nodeLabel.deleteMany({
    where: { nodeId: id, labelId },
  });

  return NextResponse.json({ success: true });
}
