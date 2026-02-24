"use client";

import { useState, useEffect, useCallback } from "react";
import { Clock } from "lucide-react";
import { FileIcon } from "@/components/file-icon";
import { type NodeData } from "@/components/context-menu";
import { formatFileSize } from "@/lib/utils";
import { PreviewModal } from "@/components/preview-modal";

export default function RecentPage() {
  const [nodes, setNodes] = useState<NodeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewNode, setPreviewNode] = useState<NodeData | null>(null);

  const fetchRecent = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/nodes?sort=date&order=desc");
      const data = await res.json();
      // Get recent files (last 50, files only)
      setNodes(data.filter((n: NodeData) => n.type === "file").slice(0, 50));
    } catch {
      console.error("Erreur");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecent();
  }, [fetchRecent]);

  function formatRelativeDate(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffH = Math.floor(diffMin / 60);
    const diffD = Math.floor(diffH / 24);

    if (diffMin < 1) return "À l'instant";
    if (diffMin < 60) return `Il y a ${diffMin} min`;
    if (diffH < 24) return `Il y a ${diffH}h`;
    if (diffD < 7) return `Il y a ${diffD}j`;
    return date.toLocaleDateString("fr-FR");
  }

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold text-[var(--foreground)] flex items-center gap-2 mb-4">
        <Clock className="w-6 h-6" />
        Récents
      </h1>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="animate-spin w-6 h-6 border-2 border-[var(--primary)] border-t-transparent rounded-full" />
        </div>
      ) : nodes.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-40 text-[var(--muted-foreground)]">
          <Clock className="w-10 h-10 mb-2 opacity-30" />
          <p className="text-sm">Aucun fichier récent</p>
        </div>
      ) : (
        <div className="border border-[var(--border)] rounded-lg overflow-hidden">
          {nodes.map((node) => (
            <div
              key={node.id}
              onClick={() => setPreviewNode(node)}
              className="flex items-center gap-3 px-4 py-3 border-t first:border-t-0 border-[var(--border)] hover:bg-[var(--muted)] cursor-pointer transition-colors"
            >
              <FileIcon type={node.type} mimeType={node.mimeType} />
              <div className="min-w-0 flex-1">
                <p className="text-sm truncate text-[var(--foreground)]">
                  {node.name}
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {formatFileSize(node.size)}
                </p>
              </div>
              <span className="text-xs text-[var(--muted-foreground)] shrink-0">
                {formatRelativeDate(node.updatedAt)}
              </span>
            </div>
          ))}
        </div>
      )}

      {previewNode && (
        <PreviewModal
          node={previewNode}
          onClose={() => setPreviewNode(null)}
        />
      )}
    </div>
  );
}
