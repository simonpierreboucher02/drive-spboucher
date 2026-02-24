import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { readFile, getAbsoluteStoragePath, getStorageRoot } from "@/lib/storage";
import path from "path";
import fs from "fs/promises";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const format = request.nextUrl.searchParams.get("format") || "html";

  const node = await prisma.node.findUnique({ where: { id } });
  if (!node || node.type !== "file" || !node.storagePath) {
    return NextResponse.json({ error: "Fichier non trouvé" }, { status: 404 });
  }

  // Check cache
  const cacheDir = path.join(getStorageRoot(), "_render");
  const cacheFile = path.join(cacheDir, `${id}_${node.updatedAt.getTime()}.${format}`);

  try {
    const cached = await fs.readFile(cacheFile, "utf-8");
    const contentType = format === "json" ? "application/json" : "text/html; charset=utf-8";
    return new NextResponse(cached, {
      headers: { "Content-Type": contentType },
    });
  } catch {
    // No cache, render
  }

  const buffer = await readFile(node.storagePath);
  const ext = node.name.split(".").pop()?.toLowerCase();

  let result: string;
  let contentType: string;

  try {
    if (ext === "docx") {
      const mammoth = await import("mammoth");
      const { value } = await mammoth.convertToHtml({ buffer });
      result = value;
      contentType = "text/html; charset=utf-8";
    } else if (ext === "xlsx" || ext === "xls") {
      const XLSX = await import("xlsx");
      const workbook = XLSX.read(buffer, { type: "buffer" });
      const sheets = workbook.SheetNames.map((name) => {
        const sheet = workbook.Sheets[name];
        const data = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1 });
        return { name, data: data.slice(0, 1000) }; // Limit rows
      });
      result = JSON.stringify({ sheets });
      contentType = "application/json";
    } else if (ext === "pptx") {
      // MVP: basic text extraction
      result = `<div class="pptx-notice"><p>Aperçu PPTX simplifié.</p><p>Téléchargez le fichier pour le contenu complet.</p></div>`;
      contentType = "text/html; charset=utf-8";
    } else {
      return NextResponse.json(
        { error: "Format non supporté" },
        { status: 400 }
      );
    }

    // Cache result
    await fs.mkdir(cacheDir, { recursive: true });
    await fs.writeFile(cacheFile, result);

    return new NextResponse(result, {
      headers: { "Content-Type": contentType },
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Erreur de rendu", details: String(err) },
      { status: 500 }
    );
  }
}
