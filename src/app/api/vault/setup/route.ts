import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { salt, iterations, verifier } = body;

  if (!salt || !iterations || !verifier) {
    return NextResponse.json(
      { error: "Missing required fields: salt, iterations, verifier" },
      { status: 400 }
    );
  }

  // Check if a vault already exists
  const existing = await prisma.vaultConfig.findFirst();
  if (existing) {
    return NextResponse.json(
      { error: "Vault already configured" },
      { status: 409 }
    );
  }

  await prisma.vaultConfig.create({
    data: {
      kdf: "pbkdf2",
      salt,
      iterations,
      verifier,
    },
  });

  await logAudit("vault.setup", null, { kdf: "pbkdf2", iterations });

  return NextResponse.json({ success: true }, { status: 201 });
}
