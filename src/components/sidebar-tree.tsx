"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ChevronRight,
  ChevronDown,
  Folder,
  Star,
  Search,
  ChevronsUpDown,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface TreeNode {
  id: string;
  name: string;
  parentId: string | null;
  childCount: number;
  favorite: boolean;
}

interface SidebarTreeProps {
  currentFolderId: string | null;
  onNavigate: (folderId: string | null) => void;
}

export function SidebarTree({ currentFolderId, onNavigate }: SidebarTreeProps) {
  const [rootNodes, setRootNodes] = useState<TreeNode[]>([]);
  const [childrenCache, setChildrenCache] = useState<
    Record<string, TreeNode[]>
  >({});
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchChildren(null).then((nodes) => {
      setRootNodes(nodes);
      setLoading(false);
    });
  }, []);

  async function fetchChildren(parentId: string | null): Promise<TreeNode[]> {
    const params = parentId ? `?parentId=${parentId}` : "";
    const res = await fetch(`/api/tree${params}`);
    return res.json();
  }

  const toggleExpand = useCallback(
    async (nodeId: string) => {
      const next = new Set(expandedNodes);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
        if (!childrenCache[nodeId]) {
          const children = await fetchChildren(nodeId);
          setChildrenCache((prev) => ({ ...prev, [nodeId]: children }));
        }
      }
      setExpandedNodes(next);
    },
    [expandedNodes, childrenCache]
  );

  function expandAll() {
    // Expand all currently loaded nodes
    const all = new Set(expandedNodes);
    rootNodes.forEach((n) => {
      if (n.childCount > 0) all.add(n.id);
    });
    Object.values(childrenCache)
      .flat()
      .forEach((n) => {
        if (n.childCount > 0) all.add(n.id);
      });
    setExpandedNodes(all);
  }

  function collapseAll() {
    setExpandedNodes(new Set());
  }

  // Filter nodes by search
  function filterNodes(nodes: TreeNode[]): TreeNode[] {
    if (!searchQuery.trim()) return nodes;
    return nodes.filter((n) =>
      n.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }

  if (loading) {
    return (
      <div className="p-3">
        <div className="animate-pulse h-4 bg-[var(--muted)] rounded w-3/4" />
      </div>
    );
  }

  const favorites = rootNodes.filter((n) => n.favorite);
  const filteredRoot = filterNodes(rootNodes);

  return (
    <div className="flex flex-col h-full">
      {/* Search + actions */}
      <div className="p-2 space-y-1">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--muted-foreground)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Chercher dossier..."
            className="w-full pl-7 pr-2 py-1 text-xs rounded border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-1 focus:ring-[var(--ring)]"
          />
        </div>
        <div className="flex justify-end">
          <button
            onClick={expandedNodes.size > 0 ? collapseAll : expandAll}
            className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] p-0.5"
            title={
              expandedNodes.size > 0 ? "Tout réduire" : "Tout développer"
            }
          >
            <ChevronsUpDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Favorites section */}
      {favorites.length > 0 && !searchQuery && (
        <div className="px-2 mb-1">
          <p className="text-[10px] uppercase text-[var(--muted-foreground)] font-medium px-1 mb-0.5">
            Favoris
          </p>
          {favorites.map((node) => (
            <TreeItem
              key={node.id}
              node={node}
              depth={0}
              currentFolderId={currentFolderId}
              expandedNodes={expandedNodes}
              childrenCache={childrenCache}
              onNavigate={onNavigate}
              onToggleExpand={toggleExpand}
              searchQuery={searchQuery}
              showStar
            />
          ))}
        </div>
      )}

      {/* Root */}
      <div className="flex-1 overflow-y-auto px-2 pb-2">
        {favorites.length > 0 && !searchQuery && (
          <p className="text-[10px] uppercase text-[var(--muted-foreground)] font-medium px-1 mb-0.5">
            Tous les dossiers
          </p>
        )}
        {/* Root button */}
        <button
          onClick={() => onNavigate(null)}
          className={cn(
            "w-full flex items-center gap-1.5 px-1 py-1 text-xs rounded transition-colors",
            currentFolderId === null
              ? "bg-[var(--primary)]/10 text-[var(--primary)] font-medium"
              : "text-[var(--foreground)] hover:bg-[var(--muted)]"
          )}
        >
          <Folder className="w-3.5 h-3.5" />
          <span className="truncate">Racine</span>
        </button>

        {filteredRoot.map((node) => (
          <TreeItem
            key={node.id}
            node={node}
            depth={1}
            currentFolderId={currentFolderId}
            expandedNodes={expandedNodes}
            childrenCache={childrenCache}
            onNavigate={onNavigate}
            onToggleExpand={toggleExpand}
            searchQuery={searchQuery}
          />
        ))}
      </div>
    </div>
  );
}

function TreeItem({
  node,
  depth,
  currentFolderId,
  expandedNodes,
  childrenCache,
  onNavigate,
  onToggleExpand,
  searchQuery,
  showStar,
}: {
  node: TreeNode;
  depth: number;
  currentFolderId: string | null;
  expandedNodes: Set<string>;
  childrenCache: Record<string, TreeNode[]>;
  onNavigate: (id: string | null) => void;
  onToggleExpand: (id: string) => void;
  searchQuery: string;
  showStar?: boolean;
}) {
  const isExpanded = expandedNodes.has(node.id);
  const isActive = currentFolderId === node.id;
  const children = childrenCache[node.id] || [];
  const filteredChildren = searchQuery
    ? children.filter((c) =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : children;

  return (
    <>
      <div
        className={cn(
          "flex items-center gap-0.5 py-1 px-1 rounded text-xs cursor-pointer transition-colors group",
          isActive
            ? "bg-[var(--primary)]/10 text-[var(--primary)] font-medium"
            : "text-[var(--foreground)] hover:bg-[var(--muted)]"
        )}
        style={{ paddingLeft: depth * 12 }}
      >
        {node.childCount > 0 ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand(node.id);
            }}
            className="p-0.5 shrink-0"
          >
            {isExpanded ? (
              <ChevronDown className="w-3 h-3" />
            ) : (
              <ChevronRight className="w-3 h-3" />
            )}
          </button>
        ) : (
          <span className="w-4" />
        )}
        <button
          onClick={() => onNavigate(node.id)}
          className="flex items-center gap-1.5 flex-1 min-w-0"
        >
          <Folder className="w-3.5 h-3.5 text-blue-500 shrink-0" />
          <span className="truncate">{node.name}</span>
          {showStar && node.favorite && (
            <Star className="w-3 h-3 text-yellow-500 fill-yellow-500 shrink-0" />
          )}
        </button>
      </div>
      {isExpanded &&
        filteredChildren.map((child) => (
          <TreeItem
            key={child.id}
            node={child}
            depth={depth + 1}
            currentFolderId={currentFolderId}
            expandedNodes={expandedNodes}
            childrenCache={childrenCache}
            onNavigate={onNavigate}
            onToggleExpand={onToggleExpand}
            searchQuery={searchQuery}
          />
        ))}
    </>
  );
}
