import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const config = await prisma.vaultConfig.findFirst();
  if (!config) {
    return NextResponse.json({ hasVault: false });
  }
  return NextResponse.json({
    hasVault: true,
    kdf: config.kdf,
    salt: config.salt,
    iterations: config.iterations,
  });
}
