"use client";

import { useState, useMemo } from "react";
import {
  Search,
  KeyRound,
  FileText,
  CreditCard,
  Star,
  Plus,
  ArrowUpDown,
  Filter,
  FolderOpen,
} from "lucide-react";
import { useVault, type VaultItemMeta } from "@/lib/store/vault";

type ItemType = "all" | "login" | "note" | "card";

interface VaultItemListProps {
  onSelectItem: (item: VaultItemMeta) => void;
  onCreateItem: () => void;
}

const TYPE_CONFIG: Record<
  string,
  { icon: typeof KeyRound; label: string; color: string }
> = {
  login: {
    icon: KeyRound,
    label: "Identifiant",
    color: "text-blue-500",
  },
  note: {
    icon: FileText,
    label: "Note sécurisée",
    color: "text-amber-500",
  },
  card: {
    icon: CreditCard,
    label: "Carte bancaire",
    color: "text-emerald-500",
  },
};

const FILTER_TABS: { key: ItemType; label: string }[] = [
  { key: "all", label: "Tous" },
  { key: "login", label: "Logins" },
  { key: "note", label: "Notes" },
  { key: "card", label: "Cartes" },
];

export function VaultItemList({
  onSelectItem,
  onCreateItem,
}: VaultItemListProps) {
  const items = useVault((s) => s.items);
  const folders = useVault((s) => s.folders);
  const toggleFavorite = useVault((s) => s.toggleFavorite);
  const loading = useVault((s) => s.loading);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<ItemType>("all");
  const [folderFilter, setFolderFilter] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);

  // Filter out trashed items
  const activeItems = useMemo(
    () => items.filter((i) => !i.deletedAt),
    [items]
  );

  const filteredItems = useMemo(() => {
    let result = activeItems;

    // Search filter (on decrypted _title)
    if (search) {
      const lowerSearch = search.toLowerCase();
      result = result.filter((item) =>
        item._title?.toLowerCase().includes(lowerSearch)
      );
    }

    // Type filter
    if (typeFilter !== "all") {
      result = result.filter((item) => item.type === typeFilter);
    }

    // Folder filter
    if (folderFilter !== null) {
      result = result.filter((item) => item.folderId === folderFilter);
    }

    // Sort by title
    result = [...result].sort((a, b) => {
      const aTitle = a._title || "";
      const bTitle = b._title || "";
      const cmp = aTitle.localeCompare(bTitle, "fr");
      return sortAsc ? cmp : -cmp;
    });

    // Favorites first
    result.sort((a, b) => {
      if (a.favorite && !b.favorite) return -1;
      if (!a.favorite && b.favorite) return 1;
      return 0;
    });

    return result;
  }, [activeItems, search, typeFilter, folderFilter, sortAsc]);

  function getTypeConfig(type: string) {
    return (
      TYPE_CONFIG[type] || {
        icon: FileText,
        label: type,
        color: "text-[var(--muted-foreground)]",
      }
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Search bar */}
      <div className="p-3 md:p-4 border-b border-[var(--border)]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted-foreground)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher dans le coffre-fort..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
          />
        </div>
      </div>

      {/* Filters row */}
      <div className="px-3 md:px-4 py-2 border-b border-[var(--border)] flex items-center gap-2 overflow-x-auto">
        {/* Type filter tabs */}
        <div className="flex gap-1 shrink-0">
          {FILTER_TABS.map((ft) => (
            <button
              key={ft.key}
              onClick={() => setTypeFilter(ft.key)}
              className={`px-2.5 py-1 text-xs rounded-full font-medium transition-colors whitespace-nowrap ${
                typeFilter === ft.key
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              {ft.label}
            </button>
          ))}
        </div>

        <div className="flex-1" />

        {/* Folder filter */}
        {folders.length > 0 && (
          <div className="relative shrink-0">
            <select
              value={folderFilter ?? "__all__"}
              onChange={(e) =>
                setFolderFilter(
                  e.target.value === "__all__" ? null : e.target.value
                )
              }
              className="appearance-none pl-7 pr-3 py-1 text-xs rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
            >
              <option value="__all__">Tous les dossiers</option>
              {folders
                .filter((f) => f._name)
                .map((f) => (
                  <option key={f.id} value={f.id}>
                    {f._name}
                  </option>
                ))}
            </select>
            <FolderOpen className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--muted-foreground)] pointer-events-none" />
          </div>
        )}

        {/* Sort toggle */}
        <button
          onClick={() => setSortAsc(!sortAsc)}
          className="shrink-0 p-1.5 rounded-md hover:bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          title={sortAsc ? "Tri A-Z" : "Tri Z-A"}
        >
          <ArrowUpDown className="w-4 h-4" />
        </button>
      </div>

      {/* Items list */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-6 h-6 border-2 border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="w-16 h-16 rounded-full bg-[var(--muted)] flex items-center justify-center mb-3">
              <Filter className="w-8 h-8 text-[var(--muted-foreground)]" />
            </div>
            <p className="text-sm text-[var(--muted-foreground)]">
              {search
                ? "Aucun résultat pour cette recherche"
                : "Aucun élément dans le coffre-fort"}
            </p>
            {!search && (
              <button
                onClick={onCreateItem}
                className="mt-3 px-4 py-2 text-sm rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] font-medium"
              >
                Ajouter un élément
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {filteredItems.map((item) => {
              const config = getTypeConfig(item.type);
              const Icon = config.icon;
              return (
                <li key={item.id}>
                  <button
                    onClick={() => onSelectItem(item)}
                    className="w-full flex items-center gap-3 px-3 md:px-4 py-3 hover:bg-[var(--muted)] transition-colors text-left"
                  >
                    <div
                      className={`w-9 h-9 rounded-lg bg-[var(--muted)] flex items-center justify-center shrink-0 ${config.color}`}
                    >
                      <Icon className="w-4.5 h-4.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[var(--foreground)] truncate">
                        {item._title || "Sans titre"}
                      </p>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        {config.label}
                      </p>
                    </div>
                    {item.favorite && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(item.id);
                        }}
                        className="shrink-0 p-1 text-yellow-500 hover:text-yellow-400"
                        title="Retirer des favoris"
                      >
                        <Star className="w-4 h-4 fill-current" />
                      </button>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Floating action button */}
      <button
        onClick={onCreateItem}
        className="fixed bottom-20 right-4 md:bottom-6 md:right-6 w-14 h-14 rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] shadow-lg flex items-center justify-center hover:opacity-90 transition-opacity z-30"
        title="Nouvel élément"
      >
        <Plus className="w-6 h-6" />
      </button>
    </div>
  );
}
