"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FolderInput,
  X,
} from "lucide-react";

interface TreeFolder {
  id: string;
  name: string;
  parentId: string | null;
  childCount: number;
}

interface MoveDialogProps {
  nodeName: string;
  nodeId: string;
  currentParentId: string | null;
  onMove: (targetParentId: string | null) => void;
  onCancel: () => void;
}

export function MoveDialog({
  nodeName,
  nodeId,
  currentParentId,
  onMove,
  onCancel,
}: MoveDialogProps) {
  const [rootFolders, setRootFolders] = useState<TreeFolder[]>([]);
  const [childrenCache, setChildrenCache] = useState<
    Record<string, TreeFolder[]>
  >({});
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFolders(null).then((folders) => {
      setRootFolders(folders);
      setLoading(false);
    });
  }, []);

  async function fetchFolders(parentId: string | null): Promise<TreeFolder[]> {
    const params = parentId ? `?parentId=${parentId}` : "";
    const res = await fetch(`/api/tree${params}`);
    return res.json();
  }

  const toggleExpand = useCallback(
    async (folderId: string) => {
      const next = new Set(expanded);
      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
        if (!childrenCache[folderId]) {
          const children = await fetchFolders(folderId);
          setChildrenCache((prev) => ({ ...prev, [folderId]: children }));
        }
      }
      setExpanded(next);
    },
    [expanded, childrenCache]
  );

  function renderFolder(folder: TreeFolder, depth: number) {
    const isExpanded = expanded.has(folder.id);
    const isSelected = selected === folder.id;
    const isCurrent = folder.id === currentParentId;
    const isSelf = folder.id === nodeId;
    const children = childrenCache[folder.id] || [];

    return (
      <div key={folder.id}>
        <div
          className={`flex items-center gap-1 py-1.5 px-2 rounded text-sm cursor-pointer transition-colors ${
            isSelf
              ? "opacity-40 cursor-not-allowed"
              : isSelected
              ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
              : "hover:bg-[var(--muted)]"
          }`}
          style={{ paddingLeft: depth * 16 + 8 }}
          onClick={() => !isSelf && setSelected(folder.id)}
        >
          {folder.childCount > 0 ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (!isSelf) toggleExpand(folder.id);
              }}
              className="p-0.5 shrink-0"
            >
              {isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </button>
          ) : (
            <span className="w-4.5" />
          )}
          <Folder className="w-4 h-4 text-blue-500 shrink-0" />
          <span className="truncate">{folder.name}</span>
          {isCurrent && (
            <span className="text-xs opacity-60 ml-auto">(actuel)</span>
          )}
        </div>
        {isExpanded &&
          children
            .filter((c) => c.id !== nodeId)
            .map((child) => renderFolder(child, depth + 1))}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg shadow-xl w-full max-w-md mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <FolderInput className="w-5 h-5 text-[var(--primary)]" />
            <h2 className="font-medium text-[var(--foreground)]">
              Deplacer &laquo;{nodeName}&raquo;
            </h2>
          </div>
          <button
            onClick={onCancel}
            className="p-1 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Folder tree */}
        <div className="p-2 max-h-80 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-20">
              <div className="animate-spin w-5 h-5 border-2 border-[var(--primary)] border-t-transparent rounded-full" />
            </div>
          ) : (
            <>
              {/* Root option */}
              <div
                className={`flex items-center gap-2 py-1.5 px-2 rounded text-sm cursor-pointer transition-colors ${
                  selected === "root"
                    ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                    : "hover:bg-[var(--muted)]"
                }`}
                onClick={() => setSelected("root")}
              >
                <Folder className="w-4 h-4 text-blue-500" />
                <span>Racine</span>
                {currentParentId === null && (
                  <span className="text-xs opacity-60 ml-auto">(actuel)</span>
                )}
              </div>
              {rootFolders.map((folder) => renderFolder(folder, 1))}
            </>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 p-4 border-t border-[var(--border)]">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm rounded-lg border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]"
          >
            Annuler
          </button>
          <button
            onClick={() => {
              const targetId = selected === "root" ? null : selected;
              if (selected !== null) onMove(targetId);
            }}
            disabled={selected === null}
            className="px-4 py-2 text-sm rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 disabled:opacity-50"
          >
            Deplacer ici
          </button>
        </div>
      </div>
    </div>
  );
}
