"use client";

interface LabelDotsProps {
  labels: Array<{ id: string; name: string; color: string }>;
  maxVisible?: number;
}

export function LabelDots({ labels, maxVisible = 3 }: LabelDotsProps) {
  if (!labels || labels.length === 0) return null;

  const visible = labels.slice(0, maxVisible);
  const overflow = labels.length - maxVisible;

  return (
    <div className="flex items-center gap-0.5 shrink-0">
      {visible.map((label) => (
        <span
          key={label.id}
          title={label.name}
          className="w-2.5 h-2.5 rounded-full inline-block"
          style={{ backgroundColor: label.color }}
        />
      ))}
      {overflow > 0 && (
        <span className="text-[10px] text-[var(--muted-foreground)] ml-0.5">
          +{overflow}
        </span>
      )}
    </div>
  );
}
