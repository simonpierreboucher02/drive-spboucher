"use client";

import { useState, useEffect, useRef } from "react";
import { Check } from "lucide-react";

interface Label {
  id: string;
  name: string;
  color: string;
}

interface LabelPickerProps {
  nodeId: string;
  currentLabels: Label[];
  availableLabels: Label[];
  onLabelsChange: (labels: Label[]) => void;
  onClose: () => void;
  x?: number;
  y?: number;
}

export function LabelPicker({
  nodeId,
  currentLabels,
  availableLabels,
  onLabelsChange,
  onClose,
  x,
  y,
}: LabelPickerProps) {
  const [selected, setSelected] = useState<Set<string>>(
    new Set(currentLabels.map((l) => l.id))
  );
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

  async function toggle(label: Label) {
    const newSelected = new Set(selected);
    const wasSelected = newSelected.has(label.id);

    try {
      if (wasSelected) {
        newSelected.delete(label.id);
        const res = await fetch(`/api/nodes/${nodeId}/labels`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ labelId: label.id }),
        });
        if (!res.ok) throw new Error();
      } else {
        newSelected.add(label.id);
        const res = await fetch(`/api/nodes/${nodeId}/labels`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ labelId: label.id }),
        });
        if (!res.ok) throw new Error();
      }
      setSelected(newSelected);
      onLabelsChange(
        availableLabels.filter((l) => newSelected.has(l.id))
      );
    } catch {
      // Revert on error - keep previous state
    }
  }

  const style: React.CSSProperties = {};
  if (x !== undefined && y !== undefined) {
    style.position = "fixed";
    style.left = Math.min(x, window.innerWidth - 220);
    style.top = Math.min(y, window.innerHeight - 300);
  }

  return (
    <div
      ref={ref}
      className="z-50 bg-[var(--card)] border border-[var(--border)] rounded-lg shadow-lg py-1 min-w-[180px]"
      style={style}
    >
      <div className="px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] uppercase">
        Pastilles
      </div>
      {availableLabels.map((label) => (
        <button
          key={label.id}
          onClick={() => toggle(label)}
          className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors"
        >
          <span
            className="w-3 h-3 rounded-full shrink-0"
            style={{ backgroundColor: label.color }}
          />
          <span className="flex-1 text-left">{label.name}</span>
          {selected.has(label.id) && (
            <Check className="w-4 h-4 text-[var(--primary)]" />
          )}
        </button>
      ))}
      {availableLabels.length === 0 && (
        <p className="px-3 py-2 text-xs text-[var(--muted-foreground)]">
          Aucun label. Créez-en dans les réglages.
        </p>
      )}
    </div>
  );
}
