"use client";

import { useState, useEffect, useCallback } from "react";
import { X, Download, Star, StarOff, Search, RefreshCw } from "lucide-react";
import { FileIcon } from "./file-icon";
import { formatFileSize } from "@/lib/utils";
import type { NodeData } from "./context-menu";

interface IndexInfo {
  job: {
    status: string;
    progress: number;
    errorMessage?: string;
  } | null;
  meta: {
    chunkCount: number;
    model: string;
    indexedAt: string;
    warnings?: string;
  } | null;
}

interface DetailPanelProps {
  node: NodeData;
  onClose: () => void;
  onToggleFavorite: (node: NodeData) => void;
}

function IndexSection({ nodeId }: { nodeId: string }) {
  const [info, setInfo] = useState<IndexInfo | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchInfo = useCallback(async () => {
    try {
      const res = await fetch(`/api/search/index?nodeId=${nodeId}`);
      const data = await res.json();
      setInfo(data);
    } catch {
      // ignore
    }
  }, [nodeId]);

  useEffect(() => {
    fetchInfo();
  }, [fetchInfo]);

  // Poll while processing
  useEffect(() => {
    if (!info?.job || !["queued", "processing"].includes(info.job.status)) return;
    const interval = setInterval(fetchInfo, 2000);
    return () => clearInterval(interval);
  }, [info?.job?.status, fetchInfo]);

  async function handleIndex() {
    setLoading(true);
    try {
      await fetch("/api/search/index", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodeId }),
      });
      await fetchInfo();
    } finally {
      setLoading(false);
    }
  }

  async function handleReindex() {
    setLoading(true);
    try {
      await fetch("/api/search/reindex", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodeId }),
      });
      await fetchInfo();
    } finally {
      setLoading(false);
    }
  }

  const status = info?.job?.status;
  const meta = info?.meta;

  let statusBadge: React.ReactNode;
  if (!info) {
    statusBadge = null;
  } else if (status === "processing") {
    statusBadge = (
      <span className="px-2 py-0.5 text-xs rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
        En cours ({info.job?.progress || 0}%)
      </span>
    );
  } else if (status === "queued") {
    statusBadge = (
      <span className="px-2 py-0.5 text-xs rounded-full bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">
        En attente
      </span>
    );
  } else if (meta) {
    statusBadge = (
      <span className="px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
        Indexé
      </span>
    );
  } else if (status === "failed") {
    statusBadge = (
      <span className="px-2 py-0.5 text-xs rounded-full bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
        Erreur
      </span>
    );
  } else {
    statusBadge = (
      <span className="px-2 py-0.5 text-xs rounded-full bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
        Non indexé
      </span>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <Search className="w-4 h-4 text-[var(--muted-foreground)]" />
        <span className="text-sm text-[var(--muted-foreground)]">Indexation</span>
        {statusBadge}
      </div>

      {meta && (
        <div className="text-xs text-[var(--muted-foreground)] space-y-0.5 ml-6 mb-2">
          <p>{meta.chunkCount} chunks | {meta.model}</p>
          <p>{new Date(meta.indexedAt).toLocaleDateString("fr-FR")}</p>
          {meta.warnings && (
            <p className="text-yellow-600 dark:text-yellow-400">{meta.warnings}</p>
          )}
        </div>
      )}

      {status === "failed" && info?.job?.errorMessage && (
        <p className="text-xs text-red-500 ml-6 mb-2">{info.job.errorMessage}</p>
      )}

      <div className="flex gap-2 ml-6">
        {!meta && status !== "queued" && status !== "processing" && (
          <button
            onClick={handleIndex}
            disabled={loading}
            className="text-xs px-2 py-1 rounded border border-[var(--border)] hover:bg-[var(--muted)] disabled:opacity-50"
          >
            Indexer
          </button>
        )}
        {meta && (
          <button
            onClick={handleReindex}
            disabled={loading || status === "queued" || status === "processing"}
            className="flex items-center gap-1 text-xs px-2 py-1 rounded border border-[var(--border)] hover:bg-[var(--muted)] disabled:opacity-50"
          >
            <RefreshCw className="w-3 h-3" />
            Réindexer
          </button>
        )}
      </div>
    </div>
  );
}

export function DetailPanel({ node, onClose, onToggleFavorite }: DetailPanelProps) {
  return (
    <div className="fixed inset-0 z-40 md:relative md:inset-auto md:z-auto">
      {/* Backdrop for mobile */}
      <div
        className="absolute inset-0 bg-black/50 md:hidden"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="absolute bottom-0 left-0 right-0 md:relative md:bottom-auto md:left-auto md:right-auto bg-[var(--card)] border-t md:border-t-0 md:border-l border-[var(--border)] rounded-t-2xl md:rounded-none w-full md:w-80 max-h-[70vh] md:max-h-none md:h-full overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-[var(--border)]">
          <h3 className="font-semibold text-[var(--foreground)] truncate">
            Détails
          </h3>
          <button
            onClick={onClose}
            className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="flex items-center gap-3">
            <FileIcon
              type={node.type}
              mimeType={node.mimeType}
              className="w-10 h-10"
            />
            <div className="min-w-0">
              <p className="font-medium text-[var(--foreground)] truncate">
                {node.name}
              </p>
              <p className="text-sm text-[var(--muted-foreground)]">
                {node.type === "folder" ? "Dossier" : node.mimeType || "Fichier"}
              </p>
            </div>
          </div>

          {node.type === "file" && (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--muted-foreground)]">Taille</span>
                <span className="text-[var(--foreground)]">
                  {formatFileSize(node.size)}
                </span>
              </div>
            </div>
          )}

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--muted-foreground)]">Créé</span>
              <span className="text-[var(--foreground)]">
                {new Date(node.createdAt).toLocaleDateString("fr-FR")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted-foreground)]">Modifié</span>
              <span className="text-[var(--foreground)]">
                {new Date(node.updatedAt).toLocaleDateString("fr-FR")}
              </span>
            </div>
          </div>

          {/* Indexation section */}
          {node.type === "file" && <IndexSection nodeId={node.id} />}

          {node.nodeLabels && node.nodeLabels.length > 0 && (
            <div>
              <span className="text-sm text-[var(--muted-foreground)]">Pastilles</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {node.nodeLabels.map((nl) => (
                  <span
                    key={nl.label.id}
                    className="px-2 py-0.5 text-xs rounded-full text-white"
                    style={{ backgroundColor: nl.label.color }}
                  >
                    {nl.label.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {node.tags && (
            <div>
              <span className="text-sm text-[var(--muted-foreground)]">Tags</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {node.tags.split(",").filter(Boolean).map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 text-xs bg-[var(--muted)] rounded-full text-[var(--foreground)]"
                  >
                    {tag.trim()}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button
              onClick={() => onToggleFavorite(node)}
              className="flex items-center gap-1 px-3 py-2 text-sm rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] transition-colors"
            >
              {node.favorite ? (
                <StarOff className="w-4 h-4" />
              ) : (
                <Star className="w-4 h-4" />
              )}
              {node.favorite ? "Retirer" : "Favori"}
            </button>
            {node.type === "file" && (
              <a
                href={`/api/files/${node.id}/download`}
                className="flex items-center gap-1 px-3 py-2 text-sm rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] transition-colors"
              >
                <Download className="w-4 h-4" />
                Télécharger
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
