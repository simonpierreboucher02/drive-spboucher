"use client";

import { useState, useRef, useEffect } from "react";

interface RenameDialogProps {
  currentName: string;
  onRename: (newName: string) => void;
  onCancel: () => void;
}

export function RenameDialog({ currentName, onRename, onCancel }: RenameDialogProps) {
  const [name, setName] = useState(currentName);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    // Select filename without extension
    const dotIdx = currentName.lastIndexOf(".");
    if (dotIdx > 0) {
      inputRef.current?.setSelectionRange(0, dotIdx);
    } else {
      inputRef.current?.select();
    }
  }, [currentName]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim() && name.trim() !== currentName) {
      onRename(name.trim());
    } else {
      onCancel();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-[var(--card)] rounded-lg p-4 w-full max-w-sm border border-[var(--border)] shadow-lg"
      >
        <h3 className="font-semibold text-[var(--foreground)] mb-3">Renommer</h3>
        <input
          ref={inputRef}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
        />
        <div className="flex justify-end gap-2 mt-4">
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-2 text-sm rounded-lg border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="px-3 py-2 text-sm rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)]"
          >
            Renommer
          </button>
        </div>
      </form>
    </div>
  );
}
