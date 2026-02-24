import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const labels = await prisma.label.findMany({
    orderBy: { sortOrder: "asc" },
  });
  return NextResponse.json(labels);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, color, sortOrder } = body;

  if (!name || !name.trim()) {
    return NextResponse.json({ error: "Nom requis." }, { status: 400 });
  }

  if (!color || !/^#[0-9a-fA-F]{6}$/.test(color)) {
    return NextResponse.json(
      { error: "Couleur hex valide requise (ex: #ef4444)." },
      { status: 400 }
    );
  }

  if (name.trim().length > 50) {
    return NextResponse.json(
      { error: "Le nom ne doit pas dépasser 50 caractères." },
      { status: 400 }
    );
  }

  const existing = await prisma.label.findUnique({
    where: { name: name.trim() },
  });
  if (existing) {
    return NextResponse.json(
      { error: "Un label avec ce nom existe déjà." },
      { status: 409 }
    );
  }

  const label = await prisma.label.create({
    data: {
      name: name.trim(),
      color,
      sortOrder: sortOrder ?? 0,
    },
  });

  return NextResponse.json(label, { status: 201 });
}
