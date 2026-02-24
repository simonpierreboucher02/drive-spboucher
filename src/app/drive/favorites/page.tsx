"use client";

import { useState, useEffect, useCallback } from "react";
import { Star } from "lucide-react";
import { FileIcon } from "@/components/file-icon";
import { ContextMenu, type NodeData } from "@/components/context-menu";
import { formatFileSize } from "@/lib/utils";
import { PreviewModal } from "@/components/preview-modal";

export default function FavoritesPage() {
  const [nodes, setNodes] = useState<NodeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    node: NodeData;
  } | null>(null);
  const [previewNode, setPreviewNode] = useState<NodeData | null>(null);

  const fetchFavorites = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/nodes?favorite=true");
      const data = await res.json();
      setNodes(data);
    } catch {
      console.error("Erreur");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  async function handleAction(action: string, node: NodeData) {
    switch (action) {
      case "toggle-favorite":
        await fetch(`/api/nodes/${node.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ favorite: !node.favorite }),
        });
        fetchFavorites();
        break;
      case "download":
        window.open(`/api/files/${node.id}/download`, "_blank");
        break;
      case "trash":
        await fetch(`/api/nodes/${node.id}/trash`, { method: "POST" });
        fetchFavorites();
        break;
    }
  }

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold text-[var(--foreground)] flex items-center gap-2 mb-4">
        <Star className="w-6 h-6" />
        Favoris
      </h1>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="animate-spin w-6 h-6 border-2 border-[var(--primary)] border-t-transparent rounded-full" />
        </div>
      ) : nodes.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-40 text-[var(--muted-foreground)]">
          <Star className="w-10 h-10 mb-2 opacity-30" />
          <p className="text-sm">Aucun favori</p>
          <p className="text-xs mt-1">
            Ajoutez des fichiers aux favoris avec le clic droit
          </p>
        </div>
      ) : (
        <div className="border border-[var(--border)] rounded-lg overflow-hidden">
          {nodes.map((node) => (
            <div
              key={node.id}
              onClick={() =>
                node.type === "file" ? setPreviewNode(node) : null
              }
              onContextMenu={(e) => {
                e.preventDefault();
                setContextMenu({ x: e.clientX, y: e.clientY, node });
              }}
              className="flex items-center gap-3 px-4 py-3 border-t first:border-t-0 border-[var(--border)] hover:bg-[var(--muted)] cursor-pointer transition-colors"
            >
              <FileIcon type={node.type} mimeType={node.mimeType} />
              <div className="min-w-0 flex-1">
                <p className="text-sm truncate text-[var(--foreground)]">
                  {node.name}
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {node.type === "file"
                    ? formatFileSize(node.size)
                    : "Dossier"}
                </p>
              </div>
              <Star className="w-4 h-4 text-yellow-500 fill-yellow-500 shrink-0" />
            </div>
          ))}
        </div>
      )}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          node={contextMenu.node}
          onClose={() => setContextMenu(null)}
          onAction={handleAction}
        />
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
