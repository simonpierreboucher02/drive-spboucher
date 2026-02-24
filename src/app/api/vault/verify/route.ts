import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import crypto from "crypto";

const attempts = new Map<string, { count: number; lastAttempt: number }>();
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

function isRateLimited(key: string): boolean {
  const record = attempts.get(key);
  if (!record) return false;

  // Reset if lockout period has passed
  if (Date.now() - record.lastAttempt > LOCKOUT_MS) {
    attempts.delete(key);
    return false;
  }

  return record.count >= MAX_ATTEMPTS;
}

function recordAttempt(key: string): void {
  const record = attempts.get(key);
  if (!record) {
    attempts.set(key, { count: 1, lastAttempt: Date.now() });
  } else {
    record.count += 1;
    record.lastAttempt = Date.now();
  }
}

function clearAttempts(key: string): void {
  attempts.delete(key);
}

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for") ||
    request.headers.get("x-real-ip") ||
    "unknown";

  if (isRateLimited(ip)) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Try again later." },
      { status: 429 }
    );
  }

  const body = await request.json();
  const { verifier } = body;

  if (!verifier) {
    return NextResponse.json(
      { ok: false, error: "Missing verifier" },
      { status: 400 }
    );
  }

  const config = await prisma.vaultConfig.findFirst();
  if (!config) {
    return NextResponse.json(
      { ok: false, error: "Vault not configured" },
      { status: 404 }
    );
  }

  // Constant-time comparison to prevent timing attacks
  const storedBuffer = Buffer.from(config.verifier, "hex");
  const providedBuffer = Buffer.from(verifier, "hex");

  let match = false;
  if (storedBuffer.length === providedBuffer.length) {
    match = crypto.timingSafeEqual(storedBuffer, providedBuffer);
  }

  if (!match) {
    recordAttempt(ip);
    await logAudit("vault.unlock.failed", null, { ip });
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  clearAttempts(ip);
  await logAudit("vault.unlock", null, { ip });

  return NextResponse.json({ ok: true });
}
