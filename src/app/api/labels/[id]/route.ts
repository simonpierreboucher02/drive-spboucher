import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const data: Record<string, unknown> = {};

  if (body.name !== undefined) {
    const name = body.name.trim();
    if (!name || name.length > 50) {
      return NextResponse.json({ error: "Nom invalide." }, { status: 400 });
    }
    const existing = await prisma.label.findFirst({
      where: { name, id: { not: id } },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Un label avec ce nom existe déjà." },
        { status: 409 }
      );
    }
    data.name = name;
  }

  if (body.color !== undefined) {
    if (!/^#[0-9a-fA-F]{6}$/.test(body.color)) {
      return NextResponse.json({ error: "Couleur invalide." }, { status: 400 });
    }
    data.color = body.color;
  }

  if (body.sortOrder !== undefined) {
    data.sortOrder = parseInt(body.sortOrder, 10);
  }

  const label = await prisma.label.update({ where: { id }, data });
  return NextResponse.json(label);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  await prisma.label.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
