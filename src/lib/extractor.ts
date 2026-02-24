import { readFile } from "./storage";
import { getFileExtension, isCodeFile } from "./utils";

export interface ExtractionResult {
  fullText: string;
  pages?: Array<{ page: number; text: string }>;
  sheets?: Array<{ name: string; text: string }>;
  warnings: string[];
  charCount: number;
}

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB

const TEXT_EXTENSIONS = new Set([
  ".txt", ".md", ".csv", ".log", ".rtf", ".tex",
]);

export function isExtractable(fileName: string, mimeType: string | null, size: number): boolean {
  if (size > MAX_FILE_SIZE) return false;

  const ext = getFileExtension(fileName).toLowerCase();
  if (mimeType === "application/pdf" || ext === ".pdf") return true;
  if (mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" || ext === ".docx") return true;
  if (mimeType === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" || mimeType === "application/vnd.ms-excel" || ext === ".xlsx" || ext === ".xls") return true;
  if (TEXT_EXTENSIONS.has(ext)) return true;
  if (isCodeFile(ext)) return true;
  if (mimeType?.startsWith("text/")) return true;

  return false;
}

async function extractPDF(buffer: Buffer): Promise<ExtractionResult> {
  const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");

  const data = new Uint8Array(buffer);
  const doc = await pdfjsLib.getDocument({ data, useSystemFonts: true }).promise;

  const pages: Array<{ page: number; text: string }> = [];
  const warnings: string[] = [];
  const textParts: string[] = [];

  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .filter((item) => "str" in item && typeof (item as { str: string }).str === "string")
      .map((item) => (item as { str: string }).str)
      .join(" ")
      .trim();

    if (pageText.length < 10) {
      warnings.push(`Page ${i}: possibly scanned (< 10 chars)`);
    }

    pages.push({ page: i, text: pageText });
    textParts.push(pageText);
  }

  const fullText = textParts.join("\n\n");
  return {
    fullText,
    pages,
    warnings,
    charCount: fullText.length,
  };
}

async function extractDOCX(buffer: Buffer): Promise<ExtractionResult> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer });

  const warnings: string[] = [];
  if (result.messages && result.messages.length > 0) {
    for (const msg of result.messages) {
      warnings.push(`DOCX: ${msg.message}`);
    }
  }

  return {
    fullText: result.value,
    warnings,
    charCount: result.value.length,
  };
}

async function extractXLSX(buffer: Buffer): Promise<ExtractionResult> {
  const XLSX = await import("xlsx");
  const workbook = XLSX.read(buffer, { type: "buffer" });

  const sheets: Array<{ name: string; text: string }> = [];
  const textParts: string[] = [];
  const warnings: string[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const csv = XLSX.utils.sheet_to_csv(sheet);
    sheets.push({ name: sheetName, text: csv });
    textParts.push(`[Sheet: ${sheetName}]\n${csv}`);
  }

  const fullText = textParts.join("\n\n");
  return {
    fullText,
    sheets,
    warnings,
    charCount: fullText.length,
  };
}

async function extractPlainText(buffer: Buffer): Promise<ExtractionResult> {
  const text = buffer.toString("utf-8");
  return {
    fullText: text,
    warnings: [],
    charCount: text.length,
  };
}

export async function extractText(
  storagePath: string,
  mimeType: string | null,
  fileName: string
): Promise<ExtractionResult> {
  const buffer = await readFile(storagePath);
  const ext = getFileExtension(fileName).toLowerCase();

  if (mimeType === "application/pdf" || ext === ".pdf") {
    return extractPDF(buffer);
  }

  if (
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    ext === ".docx"
  ) {
    return extractDOCX(buffer);
  }

  if (
    mimeType === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
    mimeType === "application/vnd.ms-excel" ||
    ext === ".xlsx" ||
    ext === ".xls"
  ) {
    return extractXLSX(buffer);
  }

  // Text, code, markdown, CSV, etc.
  if (TEXT_EXTENSIONS.has(ext) || isCodeFile(ext) || mimeType?.startsWith("text/")) {
    return extractPlainText(buffer);
  }

  return {
    fullText: "",
    warnings: [`Unsupported file type: ${mimeType || ext}`],
    charCount: 0,
  };
}
