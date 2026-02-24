import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import crypto from "crypto";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { currentVerifier, newSalt, newIterations, newVerifier, items, folders } = body;

  if (!currentVerifier || !newSalt || !newIterations || !newVerifier) {
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 }
    );
  }

  // Verify current master password first
  const config = await prisma.vaultConfig.findFirst();
  if (!config) {
    return NextResponse.json(
      { error: "Vault not configured" },
      { status: 404 }
    );
  }

  const storedBuffer = Buffer.from(config.verifier, "hex");
  const providedBuffer = Buffer.from(currentVerifier, "hex");

  let match = false;
  if (storedBuffer.length === providedBuffer.length) {
    match = crypto.timingSafeEqual(storedBuffer, providedBuffer);
  }

  if (!match) {
    return NextResponse.json(
      { error: "Current verifier does not match" },
      { status: 401 }
    );
  }

  // Atomic transaction: update config + all re-wrapped items + folders
  await prisma.$transaction(async (tx) => {
    // Update vault config
    await tx.vaultConfig.update({
      where: { id: config.id },
      data: {
        salt: newSalt,
        iterations: newIterations,
        verifier: newVerifier,
      },
    });

    // Update all items with re-wrapped keys
    if (Array.isArray(items)) {
      for (const item of items) {
        await tx.vaultItem.update({
          where: { id: item.id },
          data: { wrappedItemKey: item.wrappedItemKey },
        });
      }
    }

    // Update all folders with re-wrapped keys
    if (Array.isArray(folders)) {
      for (const folder of folders) {
        await tx.vaultFolder.update({
          where: { id: folder.id },
          data: { wrappedKey: folder.wrappedKey },
        });
      }
    }
  });

  await logAudit("vault.rotate", null, {
    iterations: newIterations,
    itemCount: items?.length ?? 0,
    folderCount: folders?.length ?? 0,
  });

  return NextResponse.json({ success: true });
}
