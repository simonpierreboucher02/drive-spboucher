import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./db";
import bcrypt from "bcryptjs";

const JWT_SECRET = new TextEncoder().encode(
  process.env.APP_JWT_SECRET || "change-this-secret"
);

const COOKIE_NAME = "drive_session";
const TOKEN_EXPIRY = "7d";

// Rate limiting: simple in-memory store
const loginAttempts = new Map<string, { count: number; lastAttempt: number }>();
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

export async function createToken(username: string): Promise<string> {
  return new SignJWT({ username })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(TOKEN_EXPIRY)
    .setIssuedAt()
    .sign(JWT_SECRET);
}

export async function verifyToken(
  token: string
): Promise<{ username: string } | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as { username: string };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<{ username: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function login(
  username: string,
  password: string,
  ip: string = "unknown"
): Promise<{ success: boolean; error?: string; token?: string }> {
  // Rate limiting
  const key = `${ip}:${username}`;
  const attempts = loginAttempts.get(key);
  if (attempts) {
    if (
      attempts.count >= MAX_ATTEMPTS &&
      Date.now() - attempts.lastAttempt < LOCKOUT_MS
    ) {
      return {
        success: false,
        error: "Trop de tentatives. Réessayez dans 15 minutes.",
      };
    }
    if (Date.now() - attempts.lastAttempt > LOCKOUT_MS) {
      loginAttempts.delete(key);
    }
  }

  const admin = await prisma.adminCredential.findUnique({
    where: { username },
  });

  if (!admin) {
    trackAttempt(key);
    return { success: false, error: "Identifiants invalides." };
  }

  const valid = await bcrypt.compare(password, admin.passwordHash);
  if (!valid) {
    trackAttempt(key);
    return { success: false, error: "Identifiants invalides." };
  }

  loginAttempts.delete(key);
  const token = await createToken(username);
  return { success: true, token };
}

function trackAttempt(key: string) {
  const existing = loginAttempts.get(key);
  loginAttempts.set(key, {
    count: (existing?.count || 0) + 1,
    lastAttempt: Date.now(),
  });
}

export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<{ success: boolean; error?: string }> {
  const admin = await prisma.adminCredential.findUnique({
    where: { username: "admin" },
  });

  if (!admin) {
    return { success: false, error: "Admin non trouvé." };
  }

  const valid = await bcrypt.compare(currentPassword, admin.passwordHash);
  if (!valid) {
    return { success: false, error: "Mot de passe actuel incorrect." };
  }

  if (newPassword.length < 6) {
    return {
      success: false,
      error: "Le nouveau mot de passe doit contenir au moins 6 caractères.",
    };
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.adminCredential.update({
    where: { username: "admin" },
    data: { passwordHash },
  });

  return { success: true };
}

export { COOKIE_NAME };
