import crypto from "crypto";
import type { ExtractionResult } from "./extractor";

export interface Chunk {
  chunkIndex: number;
  text: string;
  textHash: string;
  pageStart?: number;
  pageEnd?: number;
  lineStart?: number;
  lineEnd?: number;
  sheetName?: string;
  charCount: number;
}

interface ChunkOptions {
  chunkSize?: number;
  overlapSize?: number;
}

function hashText(text: string): string {
  return crypto.createHash("sha256").update(text).digest("hex");
}

function splitWithOverlap(
  text: string,
  chunkSize: number,
  overlapSize: number
): string[] {
  if (text.length <= chunkSize) return [text];

  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    chunks.push(text.slice(start, end));
    if (end >= text.length) break;
    start += chunkSize - overlapSize;
  }
  return chunks;
}

function chunkPDFPages(
  pages: Array<{ page: number; text: string }>,
  chunkSize: number,
  overlapSize: number
): Chunk[] {
  const chunks: Chunk[] = [];
  let idx = 0;

  let accText = "";
  let accPageStart = pages[0]?.page ?? 1;

  for (const page of pages) {
    if (!page.text.trim()) continue;

    if (accText.length + page.text.length + 1 <= chunkSize) {
      accText += (accText ? "\n\n" : "") + page.text;
    } else {
      // Flush accumulated text
      if (accText) {
        const parts = splitWithOverlap(accText, chunkSize, overlapSize);
        for (const part of parts) {
          chunks.push({
            chunkIndex: idx++,
            text: part,
            textHash: hashText(part),
            pageStart: accPageStart,
            pageEnd: page.page - 1,
            charCount: part.length,
          });
        }
      }
      accText = page.text;
      accPageStart = page.page;
    }
  }

  // Flush remaining
  if (accText) {
    const lastPage = pages[pages.length - 1]?.page ?? accPageStart;
    const parts = splitWithOverlap(accText, chunkSize, overlapSize);
    for (const part of parts) {
      chunks.push({
        chunkIndex: idx++,
        text: part,
        textHash: hashText(part),
        pageStart: accPageStart,
        pageEnd: lastPage,
        charCount: part.length,
      });
    }
  }

  return chunks;
}

function chunkSheets(
  sheets: Array<{ name: string; text: string }>,
  chunkSize: number,
  overlapSize: number
): Chunk[] {
  const chunks: Chunk[] = [];
  let idx = 0;

  for (const sheet of sheets) {
    if (!sheet.text.trim()) continue;

    const parts = splitWithOverlap(sheet.text, chunkSize, overlapSize);
    for (const part of parts) {
      chunks.push({
        chunkIndex: idx++,
        text: part,
        textHash: hashText(part),
        sheetName: sheet.name,
        charCount: part.length,
      });
    }
  }

  return chunks;
}

function chunkCode(text: string, linesPerChunk: number = 50): Chunk[] {
  const lines = text.split("\n");
  const chunks: Chunk[] = [];
  let idx = 0;

  for (let i = 0; i < lines.length; i += linesPerChunk) {
    const chunkLines = lines.slice(i, i + linesPerChunk);
    const chunkText = chunkLines.join("\n");
    if (!chunkText.trim()) continue;

    chunks.push({
      chunkIndex: idx++,
      text: chunkText,
      textHash: hashText(chunkText),
      lineStart: i + 1,
      lineEnd: Math.min(i + linesPerChunk, lines.length),
      charCount: chunkText.length,
    });
  }

  return chunks;
}

function chunkGeneric(
  text: string,
  chunkSize: number,
  overlapSize: number
): Chunk[] {
  const parts = splitWithOverlap(text, chunkSize, overlapSize);
  return parts.map((part, idx) => ({
    chunkIndex: idx,
    text: part,
    textHash: hashText(part),
    charCount: part.length,
  }));
}

export function chunkText(
  extraction: ExtractionResult,
  options?: ChunkOptions,
  isCode?: boolean
): Chunk[] {
  const chunkSize = options?.chunkSize ?? 1000;
  const overlapSize = options?.overlapSize ?? 150;

  if (!extraction.fullText.trim()) return [];

  // PDF with pages
  if (extraction.pages && extraction.pages.length > 0) {
    return chunkPDFPages(extraction.pages, chunkSize, overlapSize);
  }

  // XLSX with sheets
  if (extraction.sheets && extraction.sheets.length > 0) {
    return chunkSheets(extraction.sheets, chunkSize, overlapSize);
  }

  // Code files
  if (isCode) {
    return chunkCode(extraction.fullText);
  }

  // Generic text
  return chunkGeneric(extraction.fullText, chunkSize, overlapSize);
}
