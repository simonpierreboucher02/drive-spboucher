"use client";

import { ChevronRight, Home } from "lucide-react";

interface BreadcrumbItem {
  id: string | null;
  name: string;
}

interface BreadcrumbsProps {
  path: BreadcrumbItem[];
  onNavigate: (id: string | null) => void;
}

export function Breadcrumbs({ path, onNavigate }: BreadcrumbsProps) {
  return (
    <div className="flex items-center gap-1 text-sm overflow-x-auto flex-nowrap min-w-0">
      <button
        onClick={() => onNavigate(null)}
        className="flex items-center gap-1 text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors shrink-0"
      >
        <Home className="w-4 h-4" />
        <span className="hidden sm:inline">Mon Drive</span>
      </button>
      {path.map((item) => (
        <div key={item.id} className="flex items-center gap-1 shrink-0">
          <ChevronRight className="w-4 h-4 text-[var(--muted-foreground)]" />
          <button
            onClick={() => onNavigate(item.id)}
            className="text-[var(--foreground)] hover:text-[var(--primary)] transition-colors truncate max-w-[150px]"
          >
            {item.name}
          </button>
        </div>
      ))}
    </div>
  );
}
