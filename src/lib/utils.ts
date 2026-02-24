import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 o";
  const k = 1024;
  const sizes = ["o", "Ko", "Mo", "Go", "To"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export function getFileExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  return idx >= 0 ? filename.substring(idx) : "";
}

export function getMimeCategory(
  mimeType: string | null
): "image" | "video" | "audio" | "pdf" | "text" | "code" | "other" {
  if (!mimeType) return "other";
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";
  if (mimeType === "application/pdf") return "pdf";
  if (mimeType.startsWith("text/")) return "text";
  if (
    mimeType.includes("javascript") ||
    mimeType.includes("json") ||
    mimeType.includes("xml") ||
    mimeType.includes("yaml")
  )
    return "code";
  return "other";
}

const CODE_EXTENSIONS = new Set([
  ".js", ".jsx", ".ts", ".tsx", ".py", ".rs", ".go", ".java", ".c", ".cpp",
  ".h", ".hpp", ".cs", ".rb", ".php", ".swift", ".kt", ".scala", ".sh",
  ".bash", ".zsh", ".sql", ".r", ".lua", ".pl", ".hs", ".elm", ".clj",
  ".ex", ".exs", ".vue", ".svelte", ".json", ".yaml", ".yml", ".xml",
  ".toml", ".ini", ".cfg", ".conf", ".env", ".dockerfile", ".makefile",
  ".graphql", ".prisma", ".css", ".scss", ".less", ".html", ".htm",
]);

export function isCodeFile(ext: string): boolean {
  return CODE_EXTENSIONS.has(ext.toLowerCase());
}

export function isOfficeFile(ext: string): boolean {
  const officeExts = new Set([".docx", ".xlsx", ".xls", ".pptx"]);
  return officeExts.has(ext.toLowerCase());
}

const LANG_MAP: Record<string, string> = {
  ".js": "javascript", ".jsx": "javascript", ".ts": "typescript",
  ".tsx": "typescript", ".py": "python", ".rs": "rust", ".go": "go",
  ".java": "java", ".c": "c", ".cpp": "cpp", ".h": "c", ".hpp": "cpp",
  ".cs": "csharp", ".rb": "ruby", ".php": "php", ".swift": "swift",
  ".kt": "kotlin", ".scala": "scala", ".sh": "shell", ".bash": "shell",
  ".sql": "sql", ".r": "r", ".lua": "lua", ".hs": "haskell",
  ".clj": "clojure", ".ex": "elixir", ".exs": "elixir",
  ".vue": "html", ".svelte": "html", ".json": "json",
  ".yaml": "yaml", ".yml": "yaml", ".xml": "xml", ".toml": "toml",
  ".graphql": "graphql", ".prisma": "prisma", ".css": "css",
  ".scss": "scss", ".less": "less", ".html": "html", ".htm": "html",
  ".md": "markdown", ".dockerfile": "dockerfile",
};

export function getMonacoLanguage(ext: string): string {
  return LANG_MAP[ext.toLowerCase()] || "plaintext";
}
