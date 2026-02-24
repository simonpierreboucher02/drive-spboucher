"use client";

import { FileIcon } from "./file-icon";

interface SemanticResult {
  nodeId: string;
  name: string;
  mimeType: string | null;
  size: number;
  score: number;
  snippet: string;
  chunkId: string;
  pageStart?: number | null;
  pageEnd?: number | null;
  lineStart?: number | null;
  lineEnd?: number | null;
  sheetName?: string | null;
  labels: Array<{ id: string; name: string; color: string }>;
  updatedAt: string;
}

interface SearchResultsProps {
  results: SemanticResult[];
  totalChunksScanned: number;
  timingMs: number;
  onResultClick: (nodeId: string) => void;
}

function ScoreBadge({ score }: { score: number }) {
  let bgClass = "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
  if (score >= 0.7) {
    bgClass = "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
  } else if (score >= 0.5) {
    bgClass = "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400";
  }

  return (
    <span className={`px-1.5 py-0.5 text-xs font-mono rounded ${bgClass}`}>
      {(score * 100).toFixed(0)}%
    </span>
  );
}

function LocationIndicator({ result }: { result: SemanticResult }) {
  const parts: string[] = [];
  if (result.pageStart != null) {
    parts.push(result.pageStart === result.pageEnd
      ? `p.${result.pageStart}`
      : `p.${result.pageStart}-${result.pageEnd}`);
  }
  if (result.lineStart != null) {
    parts.push(`L${result.lineStart}-${result.lineEnd}`);
  }
  if (result.sheetName) {
    parts.push(result.sheetName);
  }

  if (parts.length === 0) return null;

  return (
    <span className="text-xs text-[var(--muted-foreground)] ml-2">
      {parts.join(" | ")}
    </span>
  );
}

export function SearchResults({
  results,
  totalChunksScanned,
  timingMs,
  onResultClick,
}: SearchResultsProps) {
  if (results.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-40 text-[var(--muted-foreground)]">
        <p className="text-sm">Aucun résultat sémantique</p>
        <p className="text-xs mt-1">
          {totalChunksScanned} chunks analysés en {timingMs}ms
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <p className="text-xs text-[var(--muted-foreground)] mb-2">
        {results.length} résultat{results.length > 1 ? "s" : ""} / {totalChunksScanned} chunks / {timingMs}ms
      </p>

      {results.map((result) => (
        <div
          key={result.chunkId}
          onClick={() => onResultClick(result.nodeId)}
          className="p-3 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] cursor-pointer transition-colors"
        >
          <div className="flex items-center gap-2 mb-1">
            <FileIcon type="file" mimeType={result.mimeType} />
            <span className="text-sm font-medium text-[var(--foreground)] truncate flex-1">
              {result.name}
            </span>
            <ScoreBadge score={result.score} />
          </div>

          <p className="text-xs text-[var(--muted-foreground)] line-clamp-2 ml-8">
            {result.snippet}
          </p>

          <div className="flex items-center ml-8 mt-1">
            <LocationIndicator result={result} />
            {result.labels.length > 0 && (
              <div className="flex gap-1 ml-2">
                {result.labels.map((label) => (
                  <span
                    key={label.id}
                    className="w-2 h-2 rounded-full inline-block"
                    style={{ backgroundColor: label.color }}
                    title={label.name}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
