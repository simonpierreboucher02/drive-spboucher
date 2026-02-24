"use client";

interface Label {
  id: string;
  name: string;
  color: string;
}

interface LabelFilterProps {
  labels: Label[];
  activeFilters: string[];
  onFilterChange: (labelIds: string[]) => void;
}

export function LabelFilter({
  labels,
  activeFilters,
  onFilterChange,
}: LabelFilterProps) {
  if (labels.length === 0) return null;

  function toggle(labelId: string) {
    if (activeFilters.includes(labelId)) {
      onFilterChange(activeFilters.filter((id) => id !== labelId));
    } else {
      onFilterChange([...activeFilters, labelId]);
    }
  }

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto py-1 flex-nowrap">
      {labels.map((label) => {
        const isActive = activeFilters.includes(label.id);
        return (
          <button
            key={label.id}
            onClick={() => toggle(label.id)}
            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs whitespace-nowrap transition-colors border shrink-0"
            style={
              isActive
                ? {
                    backgroundColor: label.color,
                    borderColor: label.color,
                    color: "#fff",
                  }
                : {
                    borderColor: label.color,
                    color: label.color,
                  }
            }
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{
                backgroundColor: isActive ? "#fff" : label.color,
              }}
            />
            {label.name}
          </button>
        );
      })}
      {activeFilters.length > 0 && (
        <button
          onClick={() => onFilterChange([])}
          className="px-2 py-0.5 rounded-full text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] shrink-0"
        >
          Effacer
        </button>
      )}
    </div>
  );
}
