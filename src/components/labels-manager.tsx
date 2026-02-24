"use client";

import { useState } from "react";
import { Plus, Edit3, Trash2, Check, X } from "lucide-react";

interface Label {
  id: string;
  name: string;
  color: string;
  sortOrder: number;
}

interface LabelsManagerProps {
  labels: Label[];
  onLabelsChange: (labels: Label[]) => void;
}

const PRESET_COLORS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e",
  "#3b82f6", "#8b5cf6", "#ec4899", "#6b7280",
];

export function LabelsManager({ labels, onLabelsChange }: LabelsManagerProps) {
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState("#3b82f6");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("");
  const [loading, setLoading] = useState(false);

  async function addLabel() {
    if (!newName.trim()) return;
    setLoading(true);
    const res = await fetch("/api/labels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName.trim(),
        color: newColor,
        sortOrder: labels.length,
      }),
    });
    if (res.ok) {
      const label = await res.json();
      onLabelsChange([...labels, label]);
      setNewName("");
    }
    setLoading(false);
  }

  function startEdit(label: Label) {
    setEditingId(label.id);
    setEditName(label.name);
    setEditColor(label.color);
  }

  async function saveEdit() {
    if (!editingId || !editName.trim()) return;
    const res = await fetch(`/api/labels/${editingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName.trim(), color: editColor }),
    });
    if (res.ok) {
      const updated = await res.json();
      onLabelsChange(labels.map((l) => (l.id === updated.id ? updated : l)));
    }
    setEditingId(null);
  }

  async function deleteLabel(id: string) {
    const res = await fetch(`/api/labels/${id}`, { method: "DELETE" });
    if (res.ok) {
      onLabelsChange(labels.filter((l) => l.id !== id));
    }
  }

  return (
    <div>
      {/* Add new label */}
      <div className="flex items-center gap-2 mb-3">
        <div className="flex items-center gap-1">
          {PRESET_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setNewColor(c)}
              className="w-5 h-5 rounded-full border-2 transition-transform"
              style={{
                backgroundColor: c,
                borderColor: newColor === c ? "var(--foreground)" : "transparent",
                transform: newColor === c ? "scale(1.2)" : "scale(1)",
              }}
            />
          ))}
        </div>
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Nouveau label"
          className="flex-1 px-2 py-1.5 text-sm rounded border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-1 focus:ring-[var(--ring)]"
          onKeyDown={(e) => e.key === "Enter" && addLabel()}
        />
        <button
          onClick={addLabel}
          disabled={loading || !newName.trim()}
          className="p-1.5 rounded bg-[var(--primary)] text-[var(--primary-foreground)] disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Labels list */}
      <div className="space-y-1">
        {labels.map((label) => (
          <div
            key={label.id}
            className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[var(--muted)] group"
          >
            {editingId === label.id ? (
              <>
                <div className="flex items-center gap-1">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => setEditColor(c)}
                      className="w-4 h-4 rounded-full border"
                      style={{
                        backgroundColor: c,
                        borderColor: editColor === c ? "var(--foreground)" : "transparent",
                      }}
                    />
                  ))}
                </div>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="flex-1 px-2 py-1 text-sm rounded border border-[var(--border)] bg-[var(--background)]"
                  onKeyDown={(e) => e.key === "Enter" && saveEdit()}
                  autoFocus
                />
                <button onClick={saveEdit} className="p-1 text-green-500">
                  <Check className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setEditingId(null)}
                  className="p-1 text-[var(--muted-foreground)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: label.color }}
                />
                <span className="flex-1 text-sm text-[var(--foreground)]">
                  {label.name}
                </span>
                <button
                  onClick={() => startEdit(label)}
                  className="p-1 text-[var(--muted-foreground)] opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => deleteLabel(label.id)}
                  className="p-1 text-[var(--muted-foreground)] hover:text-[var(--destructive)] opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        ))}
        {labels.length === 0 && (
          <p className="text-sm text-[var(--muted-foreground)] py-2">
            Aucun label. Ajoutez-en un ci-dessus.
          </p>
        )}
      </div>
    </div>
  );
}
