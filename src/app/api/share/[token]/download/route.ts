import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAbsoluteStoragePath } from "@/lib/storage";
import { jwtVerify } from "jose";
import fs from "fs";
import { Readable } from "stream";
import archiver from "archiver";

const JWT_SECRET = new TextEncoder().encode(
  process.env.APP_JWT_SECRET || "change-this-secret"
);

async function collectFolderFiles(
  nodeId: string
): Promise<Array<{ name: string; storagePath: string; relativePath: string }>> {
  const files: Array<{ name: string; storagePath: string; relativePath: string }> = [];

  async function walk(parentId: string, pathPrefix: string) {
    const children = await prisma.node.findMany({
      where: { parentId, isTrashed: false },
    });

    for (const child of children) {
      const childPath = pathPrefix ? `${pathPrefix}/${child.name}` : child.name;
      if (child.type === "file" && child.storagePath) {
        files.push({
          name: child.name,
          storagePath: child.storagePath,
          relativePath: childPath,
        });
      } else if (child.type === "folder") {
        await walk(child.id, childPath);
      }
    }
  }

  await walk(nodeId, "");
  return files;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  const link = await prisma.shareLink.findUnique({
    where: { token },
    include: { node: true },
  });

  if (!link || link.revokedAt) {
    return NextResponse.json(
      { error: "Lien invalide ou révoqué" },
      { status: 404 }
    );
  }

  if (link.expiresAt && new Date() > link.expiresAt) {
    return NextResponse.json({ error: "Lien expiré" }, { status: 410 });
  }

  // Check password protection
  if (link.passwordHash) {
    const authHeader = request.nextUrl.searchParams.get("st");
    if (!authHeader) {
      return NextResponse.json(
        { error: "Authentification requise" },
        { status: 401 }
      );
    }

    try {
      const { payload } = await jwtVerify(authHeader, JWT_SECRET);
      if (payload.shareToken !== token) {
        return NextResponse.json({ error: "Token invalide" }, { status: 403 });
      }
    } catch {
      return NextResponse.json(
        { error: "Token expiré ou invalide" },
        { status: 403 }
      );
    }
  }

  const { node } = link;

  // Single file download
  if (node.type === "file" && node.storagePath) {
    const absPath = getAbsoluteStoragePath(node.storagePath);
    const stat = fs.statSync(absPath);
    const stream = fs.createReadStream(absPath);
    const webStream = Readable.toWeb(stream) as ReadableStream;

    return new NextResponse(webStream, {
      headers: {
        "Content-Type": node.mimeType || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(node.name)}"`,
        "Content-Length": stat.size.toString(),
      },
    });
  }

  // Folder download as zip
  if (node.type === "folder") {
    const files = await collectFolderFiles(node.id);

    const archive = archiver("zip", { zlib: { level: 5 } });

    for (const file of files) {
      const absPath = getAbsoluteStoragePath(file.storagePath);
      archive.file(absPath, { name: file.relativePath });
    }

    const passthrough = new (await import("stream")).PassThrough();
    archive.pipe(passthrough);
    archive.finalize();

    const webStream = Readable.toWeb(passthrough) as ReadableStream;

    return new NextResponse(webStream, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(node.name)}.zip"`,
      },
    });
  }

  return NextResponse.json({ error: "Type non supporté" }, { status: 400 });
}
