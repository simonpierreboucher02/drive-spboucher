import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

// POST: Import encrypted vault data from JSON
export async function POST(request: NextRequest) {
  const body = await request.json();

  if (!body || !body.version) {
    return NextResponse.json(
      { error: "Invalid import data format" },
      { status: 400 }
    );
  }

  const { folders, items } = body;

  if (!Array.isArray(folders) && !Array.isArray(items)) {
    return NextResponse.json(
      { error: "Import data must contain folders and/or items arrays" },
      { status: 400 }
    );
  }

  let importedFolders = 0;
  let importedItems = 0;
  let importedHistory = 0;

  await prisma.$transaction(async (tx) => {
    // Import folders first (maintain parent references)
    if (Array.isArray(folders)) {
      for (const folder of folders) {
        await tx.vaultFolder.create({
          data: {
            id: folder.id,
            nameCiphertext: folder.nameCiphertext,
            nameIv: folder.nameIv,
            wrappedKey: folder.wrappedKey,
            parentId: folder.parentId || null,
            sortOrder: folder.sortOrder ?? 0,
          },
        });
        importedFolders++;
      }
    }

    // Import items
    if (Array.isArray(items)) {
      for (const item of items) {
        await tx.vaultItem.create({
          data: {
            id: item.id,
            type: item.type || "login",
            folderId: item.folderId || null,
            titleCiphertext: item.titleCiphertext,
            titleIv: item.titleIv,
            ciphertext: item.ciphertext,
            iv: item.iv,
            wrappedItemKey: item.wrappedItemKey,
            favorite: item.favorite ?? false,
            deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
          },
        });
        importedItems++;

        // Import item history
        if (Array.isArray(item.history)) {
          for (const h of item.history) {
            await tx.vaultItemHistory.create({
              data: {
                id: h.id,
                itemId: item.id,
                ciphertext: h.ciphertext,
                iv: h.iv,
                wrappedItemKey: h.wrappedItemKey,
              },
            });
            importedHistory++;
          }
        }
      }
    }
  });

  await logAudit("vault.import", null, {
    importedFolders,
    importedItems,
    importedHistory,
  });

  return NextResponse.json({
    success: true,
    imported: {
      folders: importedFolders,
      items: importedItems,
      history: importedHistory,
    },
  });
}
