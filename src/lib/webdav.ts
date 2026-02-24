import { prisma } from "./db";
import {
  readFile,
  writeFile,
  deleteFile,
  generateStoragePath,
  copyFile as copyStorageFile,
  ensureStorageDir,
} from "./storage";
import { getFileExtension } from "./utils";
import { logAudit } from "./audit";
import { queueIndexJob } from "./indexing";
import bcrypt from "bcryptjs";

// Verify Basic Auth credentials
export async function verifyBasicAuth(
  authHeader: string | null
): Promise<boolean> {
  if (!authHeader || !authHeader.startsWith("Basic ")) {
    return false;
  }

  const base64 = authHeader.slice(6);
  const decoded = Buffer.from(base64, "base64").toString("utf-8");
  const [username, password] = decoded.split(":");

  if (!username || !password) return false;

  const admin = await prisma.adminCredential.findUnique({
    where: { username },
  });

  if (!admin) return false;

  return await bcrypt.compare(password, admin.passwordHash);
}

export interface WebDAVNode {
  id: string;
  name: string;
  type: string;
  mimeType: string | null;
  size: number;
  storagePath: string | null;
  createdAt: Date;
  updatedAt: Date;
  parentId: string | null;
}

interface ResolveResult {
  node: WebDAVNode | null;
  found: boolean;
}

// Resolve a WebDAV path to a Node (or null for root)
export async function resolveWebDAVPath(
  davPath: string
): Promise<ResolveResult> {
  // Clean the path
  const cleanPath = davPath.replace(/^\/dav\/?/, "").replace(/\/+$/, "");
  if (!cleanPath || cleanPath === "") {
    return { node: null, found: true }; // Root
  }

  const parts = decodeURIComponent(cleanPath).split("/").filter(Boolean);
  let parentId: string | null = null;

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const found: WebDAVNode | null = await prisma.node.findFirst({
      where: {
        parentId,
        name: part,
        isTrashed: false,
      },
    });

    if (!found) {
      return { node: null, found: false };
    }

    if (i === parts.length - 1) {
      return { node: found, found: true };
    }

    if (found.type !== "folder") {
      return { node: null, found: false };
    }

    parentId = found.id;
  }

  return { node: null, found: false };
}

// Get parent path and filename from a WebDAV path
export function getParentAndName(davPath: string): {
  parentPath: string;
  name: string;
} {
  let cleanPath = davPath.replace(/^\/dav\/?/, "").replace(/\/+$/, "");
  const decoded = decodeURIComponent(cleanPath);
  const parts = decoded.split("/").filter(Boolean);

  if (parts.length === 0) {
    return { parentPath: "", name: "" };
  }

  const name = parts[parts.length - 1];
  const parentPath = parts.slice(0, -1).join("/");

  return { parentPath, name };
}

// List children of a node (or root)
export async function listChildren(
  nodeId: string | null
): Promise<
  Array<{
    id: string;
    name: string;
    type: string;
    mimeType: string | null;
    size: number;
    createdAt: Date;
    updatedAt: Date;
  }>
> {
  return prisma.node.findMany({
    where: {
      parentId: nodeId,
      isTrashed: false,
    },
    orderBy: { name: "asc" },
  });
}

// Generate WebDAV XML for PROPFIND
export function generatePropfindXML(
  basePath: string,
  entries: Array<{
    href: string;
    isCollection: boolean;
    size: number;
    mimeType: string | null;
    createdAt: Date;
    updatedAt: Date;
    displayName: string;
  }>
): string {
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml +=
    '<D:multistatus xmlns:D="DAV:">\n';

  for (const entry of entries) {
    const encodedHref = entry.href
      .split("/")
      .map((p) => encodeURIComponent(p))
      .join("/");

    xml += "  <D:response>\n";
    xml += `    <D:href>${encodedHref}</D:href>\n`;
    xml += "    <D:propstat>\n";
    xml += "      <D:prop>\n";
    xml += `        <D:displayname>${escapeXml(entry.displayName)}</D:displayname>\n`;

    if (entry.isCollection) {
      xml += "        <D:resourcetype><D:collection/></D:resourcetype>\n";
    } else {
      xml += "        <D:resourcetype/>\n";
      xml += `        <D:getcontentlength>${entry.size}</D:getcontentlength>\n`;
      xml += `        <D:getcontenttype>${entry.mimeType || "application/octet-stream"}</D:getcontenttype>\n`;
    }

    xml += `        <D:creationdate>${entry.createdAt.toISOString()}</D:creationdate>\n`;
    xml += `        <D:getlastmodified>${entry.updatedAt.toUTCString()}</D:getlastmodified>\n`;
    xml += `        <D:getetag>"${entry.updatedAt.getTime()}"</D:getetag>\n`;

    xml += "      </D:prop>\n";
    xml += "      <D:status>HTTP/1.1 200 OK</D:status>\n";
    xml += "    </D:propstat>\n";
    xml += "  </D:response>\n";
  }

  xml += "</D:multistatus>";
  return xml;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// WebDAV PUT: create/update file
export async function davPut(
  path: string,
  data: Buffer,
  contentType: string | null
): Promise<{ status: number; nodeId?: string }> {
  await ensureStorageDir();

  const { parentPath, name } = getParentAndName(path);

  // Resolve parent
  let parentId: string | null = null;
  if (parentPath) {
    const { node: parentNode, found } = await resolveWebDAVPath(
      `/dav/${parentPath}`
    );
    if (!found || (parentNode && parentNode.type !== "folder")) {
      return { status: 409 }; // Conflict - parent doesn't exist
    }
    parentId = parentNode?.id || null;
  }

  // Check if file already exists
  const existing = await prisma.node.findFirst({
    where: { parentId, name, isTrashed: false },
  });

  const ext = getFileExtension(name);
  const storagePath = generateStoragePath(ext);
  await writeFile(storagePath, data);

  if (existing && existing.type === "file") {
    // Update existing file (create version)
    if (existing.storagePath) {
      const lastVersion = await prisma.fileVersion.findFirst({
        where: { nodeId: existing.id },
        orderBy: { versionNumber: "desc" },
      });
      await prisma.fileVersion.create({
        data: {
          nodeId: existing.id,
          versionNumber: (lastVersion?.versionNumber || 0) + 1,
          storagePath: existing.storagePath,
          size: existing.size,
        },
      });
    }

    await prisma.node.update({
      where: { id: existing.id },
      data: {
        storagePath,
        size: data.length,
        mimeType: contentType || "application/octet-stream",
      },
    });

    await logAudit("webdav.put.update", existing.id, { name });
    queueIndexJob(existing.id).catch(() => {});
    return { status: 204, nodeId: existing.id };
  }

  // Create new file
  const node = await prisma.node.create({
    data: {
      name,
      type: "file",
      mimeType: contentType || "application/octet-stream",
      size: data.length,
      storagePath,
      parentId,
    },
  });

  await logAudit("webdav.put.create", node.id, { name });
  queueIndexJob(node.id).catch(() => {});
  return { status: 201, nodeId: node.id };
}

// WebDAV MKCOL: create folder
export async function davMkcol(
  path: string
): Promise<{ status: number }> {
  const { parentPath, name } = getParentAndName(path);

  let parentId: string | null = null;
  if (parentPath) {
    const { node: parentNode, found } = await resolveWebDAVPath(
      `/dav/${parentPath}`
    );
    if (!found || (parentNode && parentNode.type !== "folder")) {
      return { status: 409 };
    }
    parentId = parentNode?.id || null;
  }

  // Check if already exists
  const existing = await prisma.node.findFirst({
    where: { parentId, name, isTrashed: false },
  });

  if (existing) {
    return { status: 405 }; // Method Not Allowed - already exists
  }

  const node = await prisma.node.create({
    data: {
      name,
      type: "folder",
      parentId,
    },
  });

  await logAudit("webdav.mkcol", node.id, { name });
  return { status: 201 };
}

// WebDAV DELETE
export async function davDelete(
  path: string
): Promise<{ status: number }> {
  const { node, found } = await resolveWebDAVPath(path);

  if (!found || !node) {
    return { status: 404 };
  }

  // Soft delete (move to trash)
  await prisma.node.update({
    where: { id: node.id },
    data: { isTrashed: true, trashedAt: new Date() },
  });

  await logAudit("webdav.delete", node.id, { name: node.name });
  return { status: 204 };
}

// WebDAV MOVE
export async function davMove(
  srcPath: string,
  destPath: string,
  overwrite: boolean
): Promise<{ status: number }> {
  const { node: srcNode, found: srcFound } = await resolveWebDAVPath(srcPath);
  if (!srcFound || !srcNode) {
    return { status: 404 };
  }

  const { parentPath: destParentPath, name: destName } =
    getParentAndName(destPath);

  let destParentId: string | null = null;
  if (destParentPath) {
    const { node: destParent, found } = await resolveWebDAVPath(
      `/dav/${destParentPath}`
    );
    if (!found || (destParent && destParent.type !== "folder")) {
      return { status: 409 };
    }
    destParentId = destParent?.id || null;
  }

  // Check for existing at destination
  const existing = await prisma.node.findFirst({
    where: { parentId: destParentId, name: destName, isTrashed: false },
  });

  if (existing) {
    if (!overwrite) {
      return { status: 412 }; // Precondition Failed
    }
    // Delete existing
    if (existing.storagePath) {
      await deleteFile(existing.storagePath);
    }
    await prisma.node.delete({ where: { id: existing.id } });
  }

  await prisma.node.update({
    where: { id: srcNode.id },
    data: { parentId: destParentId, name: destName },
  });

  await logAudit("webdav.move", srcNode.id, { from: srcPath, to: destPath });
  return { status: existing ? 204 : 201 };
}

// WebDAV COPY
export async function davCopy(
  srcPath: string,
  destPath: string,
  overwrite: boolean
): Promise<{ status: number }> {
  const { node: srcNode, found: srcFound } = await resolveWebDAVPath(srcPath);
  if (!srcFound || !srcNode) {
    return { status: 404 };
  }

  const { parentPath: destParentPath, name: destName } =
    getParentAndName(destPath);

  let destParentId: string | null = null;
  if (destParentPath) {
    const { node: destParent, found } = await resolveWebDAVPath(
      `/dav/${destParentPath}`
    );
    if (!found || (destParent && destParent.type !== "folder")) {
      return { status: 409 };
    }
    destParentId = destParent?.id || null;
  }

  // Check for existing at destination
  const existing = await prisma.node.findFirst({
    where: { parentId: destParentId, name: destName, isTrashed: false },
  });

  if (existing) {
    if (!overwrite) {
      return { status: 412 };
    }
    if (existing.storagePath) {
      await deleteFile(existing.storagePath);
    }
    await prisma.node.delete({ where: { id: existing.id } });
  }

  // Copy node (and storage file if applicable)
  await copyNodeRecursive(srcNode.id, destParentId, destName);

  await logAudit("webdav.copy", srcNode.id, { from: srcPath, to: destPath });
  return { status: existing ? 204 : 201 };
}

async function copyNodeRecursive(
  srcId: string,
  destParentId: string | null,
  destName: string
) {
  const src = await prisma.node.findUnique({ where: { id: srcId } });
  if (!src) return;

  let newStoragePath: string | null = null;
  if (src.storagePath) {
    const ext = getFileExtension(src.name);
    newStoragePath = generateStoragePath(ext);
    await copyStorageFile(src.storagePath, newStoragePath);
  }

  const newNode = await prisma.node.create({
    data: {
      name: destName,
      type: src.type,
      mimeType: src.mimeType,
      size: src.size,
      storagePath: newStoragePath,
      parentId: destParentId,
    },
  });

  if (src.type === "folder") {
    const children = await prisma.node.findMany({
      where: { parentId: srcId, isTrashed: false },
    });
    for (const child of children) {
      await copyNodeRecursive(child.id, newNode.id, child.name);
    }
  }
}
