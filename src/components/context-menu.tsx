"use client";

import { useEffect, useRef } from "react";
import {
  Download,
  Edit3,
  Copy,
  FolderInput,
  Trash2,
  Star,
  StarOff,
  RotateCcw,
  Trash,
  Info,
  Tag,
  Share2,
} from "lucide-react";

export interface NodeData {
  id: string;
  name: string;
  type: string;
  mimeType: string | null;
  size: number;
  storagePath: string | null;
  isTrashed: boolean;
  trashedAt: string | null;
  favorite: boolean;
  tags: string;
  createdAt: string;
  updatedAt: string;
  parentId: string | null;
  nodeLabels?: Array<{
    label: { id: string; name: string; color: string };
  }>;
}

interface ContextMenuProps {
  x: number;
  y: number;
  node: NodeData;
  onClose: () => void;
  onAction: (action: string, node: NodeData) => void;
  isTrashed?: boolean;
}

export function ContextMenu({
  x,
  y,
  node,
  onClose,
  onAction,
  isTrashed,
}: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as HTMLElement)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [onClose]);

  const adjustedX = Math.min(x, window.innerWidth - 200);
  const adjustedY = Math.min(y, window.innerHeight - 300);

  const items = isTrashed
    ? [
        { label: "Restaurer", icon: RotateCcw, action: "restore" },
        { label: "Supprimer définitivement", icon: Trash, action: "delete-permanent" },
      ]
    : [
        ...(node.type === "file"
          ? [{ label: "Télécharger", icon: Download, action: "download" }]
          : []),
        { label: "Renommer", icon: Edit3, action: "rename" },
        { label: "Copier", icon: Copy, action: "copy" },
        { label: "Déplacer", icon: FolderInput, action: "move" },
        {
          label: node.favorite ? "Retirer des favoris" : "Ajouter aux favoris",
          icon: node.favorite ? StarOff : Star,
          action: "toggle-favorite",
        },
        { label: "Partager", icon: Share2, action: "share" },
        { label: "Pastilles", icon: Tag, action: "labels" },
        { label: "Détails", icon: Info, action: "details" },
        { label: "Mettre à la corbeille", icon: Trash2, action: "trash" },
      ];

  return (
    <div
      ref={ref}
      className="fixed z-50 bg-[var(--card)] border border-[var(--border)] rounded-lg shadow-lg py-1 min-w-[180px]"
      style={{ left: adjustedX, top: adjustedY }}
    >
      {items.map((item) => (
        <button
          key={item.action}
          onClick={() => {
            onAction(item.action, node);
            onClose();
          }}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors"
        >
          <item.icon className="w-4 h-4" />
          {item.label}
        </button>
      ))}
    </div>
  );
}
