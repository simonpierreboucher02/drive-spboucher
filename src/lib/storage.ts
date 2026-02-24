import fs from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";

const STORAGE_ROOT =
  process.env.STORAGE_ROOT || path.join(process.cwd(), "drive-data", "storage");

export function getStorageRoot(): string {
  return STORAGE_ROOT;
}

export async function ensureStorageDir(): Promise<void> {
  await fs.mkdir(STORAGE_ROOT, { recursive: true });
}

export function generateStoragePath(extension?: string): string {
  const id = uuidv4();
  const subDir = id.substring(0, 2);
  const fileName = extension ? `${id}${extension}` : id;
  return path.join(subDir, fileName);
}

export function getAbsoluteStoragePath(relativePath: string): string {
  return path.join(STORAGE_ROOT, relativePath);
}

export async function writeFile(
  relativePath: string,
  data: Buffer
): Promise<void> {
  const absPath = getAbsoluteStoragePath(relativePath);
  await fs.mkdir(path.dirname(absPath), { recursive: true });
  await fs.writeFile(absPath, data);
}

export async function readFile(relativePath: string): Promise<Buffer> {
  const absPath = getAbsoluteStoragePath(relativePath);
  return fs.readFile(absPath);
}

export async function deleteFile(relativePath: string): Promise<void> {
  const absPath = getAbsoluteStoragePath(relativePath);
  try {
    await fs.unlink(absPath);
  } catch {
    // File may already be deleted
  }
}

export async function copyFile(
  srcRelative: string,
  destRelative: string
): Promise<void> {
  const srcAbs = getAbsoluteStoragePath(srcRelative);
  const destAbs = getAbsoluteStoragePath(destRelative);
  await fs.mkdir(path.dirname(destAbs), { recursive: true });
  await fs.copyFile(srcAbs, destAbs);
}

export async function fileExists(relativePath: string): Promise<boolean> {
  try {
    await fs.access(getAbsoluteStoragePath(relativePath));
    return true;
  } catch {
    return false;
  }
}

export async function getFileSize(relativePath: string): Promise<number> {
  const stat = await fs.stat(getAbsoluteStoragePath(relativePath));
  return stat.size;
}

export async function ensureChunksDir(uploadId: string): Promise<string> {
  const chunksDir = path.join(STORAGE_ROOT, "_chunks", uploadId);
  await fs.mkdir(chunksDir, { recursive: true });
  return chunksDir;
}

export async function writeChunk(
  uploadId: string,
  index: number,
  data: Buffer
): Promise<void> {
  const chunksDir = await ensureChunksDir(uploadId);
  await fs.writeFile(path.join(chunksDir, `chunk_${index}`), data);
}

export async function assembleChunks(
  uploadId: string,
  totalChunks: number,
  destRelativePath: string
): Promise<void> {
  const chunksDir = path.join(STORAGE_ROOT, "_chunks", uploadId);
  const destAbs = getAbsoluteStoragePath(destRelativePath);
  await fs.mkdir(path.dirname(destAbs), { recursive: true });

  const writeStream = await fs.open(destAbs, "w");
  try {
    for (let i = 0; i < totalChunks; i++) {
      const chunkPath = path.join(chunksDir, `chunk_${i}`);
      const chunkData = await fs.readFile(chunkPath);
      await writeStream.write(chunkData);
    }
  } finally {
    await writeStream.close();
  }

  // Clean up chunks
  await fs.rm(chunksDir, { recursive: true, force: true });
}
