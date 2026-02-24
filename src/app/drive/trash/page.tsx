"use client";

import { useState, useEffect, useCallback } from "react";
import { Trash2, RotateCcw, AlertTriangle } from "lucide-react";
import { FileIcon } from "@/components/file-icon";
import { ContextMenu, type NodeData } from "@/components/context-menu";
import { formatFileSize } from "@/lib/utils";

export default function TrashPage() {
  const [nodes, setNodes] = useState<NodeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    node: NodeData;
  } | null>(null);
  const [confirmEmpty, setConfirmEmpty] = useState(false);

  const fetchTrashed = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/nodes?includeTrashed=true");
      const data = await res.json();
      setNodes(data.filter((n: NodeData) => n.isTrashed));
    } catch {
      console.error("Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTrashed();
  }, [fetchTrashed]);

  async function handleAction(action: string, node: NodeData) {
    switch (action) {
      case "restore":
        await fetch(`/api/nodes/${node.id}/restore`, { method: "POST" });
        fetchTrashed();
        break;
      case "delete-permanent":
        await fetch(`/api/nodes/${node.id}`, { method: "DELETE" });
        fetchTrashed();
        break;
    }
  }

  async function emptyTrash() {
    for (const node of nodes) {
      await fetch(`/api/nodes/${node.id}`, { method: "DELETE" });
    }
    setConfirmEmpty(false);
    fetchTrashed();
  }

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold text-[var(--foreground)] flex items-center gap-2">
          <Trash2 className="w-6 h-6" />
          Corbeille
        </h1>
        {nodes.length > 0 && (
          <button
            onClick={() => setConfirmEmpty(true)}
            className="text-sm px-3 py-1.5 rounded-lg text-[var(--destructive)] border border-[var(--destructive)] hover:bg-[var(--destructive)] hover:text-white transition-colors"
          >
            Vider la corbeille
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="animate-spin w-6 h-6 border-2 border-[var(--primary)] border-t-transparent rounded-full" />
        </div>
      ) : nodes.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-40 text-[var(--muted-foreground)]">
          <Trash2 className="w-10 h-10 mb-2 opacity-30" />
          <p className="text-sm">La corbeille est vide</p>
        </div>
      ) : (
        <div className="border border-[var(--border)] rounded-lg overflow-hidden">
          {nodes.map((node) => (
            <div
              key={node.id}
              onContextMenu={(e) => {
                e.preventDefault();
                setContextMenu({ x: e.clientX, y: e.clientY, node });
              }}
              className="flex items-center justify-between px-4 py-3 border-t first:border-t-0 border-[var(--border)] hover:bg-[var(--muted)] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileIcon type={node.type} mimeType={node.mimeType} />
                <div className="min-w-0">
                  <p className="text-sm truncate text-[var(--foreground)]">
                    {node.name}
                  </p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    {node.type === "file" ? formatFileSize(node.size) : "Dossier"}
                    {" · Supprimé le "}
                    {node.trashedAt
                      ? new Date(node.trashedAt).toLocaleDateString("fr-FR")
                      : "—"}
                  </p>
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <button
                  onClick={() => handleAction("restore", node)}
                  className="p-2 rounded-lg hover:bg-[var(--background)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  title="Restaurer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleAction("delete-permanent", node)}
                  className="p-2 rounded-lg hover:bg-[var(--background)] text-[var(--muted-foreground)] hover:text-[var(--destructive)]"
                  title="Supprimer définitivement"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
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
          isTrashed
        />
      )}

      {confirmEmpty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-[var(--card)] rounded-lg p-4 w-full max-w-sm border border-[var(--border)] shadow-lg">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-5 h-5 text-[var(--destructive)]" />
              <h3 className="font-semibold text-[var(--foreground)]">
                Vider la corbeille ?
              </h3>
            </div>
            <p className="text-sm text-[var(--muted-foreground)] mb-4">
              Cette action supprimera définitivement {nodes.length} élément(s).
              Impossible d&apos;annuler.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmEmpty(false)}
                className="px-3 py-2 text-sm rounded-lg border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]"
              >
                Annuler
              </button>
              <button
                onClick={emptyTrash}
                className="px-3 py-2 text-sm rounded-lg bg-[var(--destructive)] text-white"
              >
                Vider
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
