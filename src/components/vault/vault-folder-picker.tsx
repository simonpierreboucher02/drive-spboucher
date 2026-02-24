"use client";

import { useState } from "react";
import { FolderOpen, ChevronDown, Plus } from "lucide-react";
import { useVault, type VaultFolderMeta } from "@/lib/store/vault";

interface VaultFolderPickerProps {
  value: string | null;
  onChange: (folderId: string | null) => void;
}

export function VaultFolderPicker({ value, onChange }: VaultFolderPickerProps) {
  const folders = useVault((s) => s.folders);
  const createFolder = useVault((s) => s.createFolder);
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");

  const selectedFolder = folders.find((f) => f.id === value);
  const displayName = selectedFolder?._name || "Aucun dossier";

  async function handleCreateFolder() {
    if (!newName.trim()) return;
    const id = await createFolder(newName.trim());
    onChange(id);
    setNewName("");
    setCreating(false);
    setOpen(false);
  }

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
        Dossier
      </label>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors"
      >
        <FolderOpen className="w-4 h-4 text-[var(--muted-foreground)]" />
        <span className="flex-1 text-left truncate">{displayName}</span>
        <ChevronDown
          className={`w-4 h-4 text-[var(--muted-foreground)] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 z-40" onClick={() => { setOpen(false); setCreating(false); }} />

          {/* Dropdown */}
          <div className="absolute top-full left-0 right-0 mt-1 z-50 bg-[var(--card)] border border-[var(--border)] rounded-lg shadow-lg overflow-hidden max-h-60 overflow-y-auto">
            {/* No folder option */}
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
              className={`w-full text-left px-3 py-2 text-sm hover:bg-[var(--muted)] transition-colors flex items-center gap-2 ${
                value === null
                  ? "text-[var(--primary)] font-medium"
                  : "text-[var(--muted-foreground)]"
              }`}
            >
              Aucun dossier
            </button>

            {/* Folder list */}
            {folders
              .filter((f) => f._name)
              .map((folder) => (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => {
                    onChange(folder.id);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-[var(--muted)] transition-colors flex items-center gap-2 ${
                    value === folder.id
                      ? "text-[var(--primary)] font-medium"
                      : "text-[var(--foreground)]"
                  }`}
                >
                  <FolderOpen className="w-4 h-4 text-[var(--muted-foreground)]" />
                  <span className="truncate">{folder._name}</span>
                </button>
              ))}

            {/* Divider */}
            <div className="border-t border-[var(--border)]" />

            {/* Create new folder */}
            {creating ? (
              <div className="p-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Nom du dossier"
                    className="flex-1 px-2 py-1.5 rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleCreateFolder();
                      }
                      if (e.key === "Escape") {
                        setCreating(false);
                        setNewName("");
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleCreateFolder}
                    disabled={!newName.trim()}
                    className="px-3 py-1.5 text-xs rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] disabled:opacity-50 font-medium"
                  >
                    OK
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setCreating(true)}
                className="w-full text-left px-3 py-2 text-sm hover:bg-[var(--muted)] transition-colors flex items-center gap-2 text-[var(--primary)]"
              >
                <Plus className="w-4 h-4" />
                Nouveau dossier
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
