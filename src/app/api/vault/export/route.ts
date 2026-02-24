import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

// GET: Export all vault data as encrypted JSON
export async function GET() {
  const config = await prisma.vaultConfig.findFirst();
  if (!config) {
    return NextResponse.json(
      { error: "Vault not configured" },
      { status: 404 }
    );
  }

  const items = await prisma.vaultItem.findMany({
    include: {
      history: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  const folders = await prisma.vaultFolder.findMany();

  const exportData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    config: {
      kdf: config.kdf,
      salt: config.salt,
      iterations: config.iterations,
      verifier: config.verifier,
    },
    folders: folders.map((f) => ({
      id: f.id,
      nameCiphertext: f.nameCiphertext,
      nameIv: f.nameIv,
      wrappedKey: f.wrappedKey,
      parentId: f.parentId,
      sortOrder: f.sortOrder,
      createdAt: f.createdAt.toISOString(),
      updatedAt: f.updatedAt.toISOString(),
    })),
    items: items.map((item) => ({
      id: item.id,
      type: item.type,
      folderId: item.folderId,
      titleCiphertext: item.titleCiphertext,
      titleIv: item.titleIv,
      ciphertext: item.ciphertext,
      iv: item.iv,
      wrappedItemKey: item.wrappedItemKey,
      favorite: item.favorite,
      deletedAt: item.deletedAt?.toISOString() ?? null,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
      history: item.history.map((h) => ({
        id: h.id,
        ciphertext: h.ciphertext,
        iv: h.iv,
        wrappedItemKey: h.wrappedItemKey,
        createdAt: h.createdAt.toISOString(),
      })),
    })),
  };

  await logAudit("vault.export", null, {
    itemCount: items.length,
    folderCount: folders.length,
  });

  return new NextResponse(JSON.stringify(exportData, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="vault-export-${Date.now()}.json"`,
    },
  });
}
