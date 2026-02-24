"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Search,
  Upload,
  FolderPlus,
  LayoutGrid,
  LayoutList,
  ArrowUpDown,
  FolderTree,
  Sparkles,
} from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { FileIcon } from "@/components/file-icon";
import { ContextMenu, type NodeData } from "@/components/context-menu";
import { DetailPanel } from "@/components/detail-panel";
import { UploadZone } from "@/components/upload-zone";
import { PreviewModal } from "@/components/preview-modal";
import { RenameDialog } from "@/components/rename-dialog";
import { NewFolderDialog } from "@/components/new-folder-dialog";
import { MoveDialog } from "@/components/move-dialog";
import { ShareDialog } from "@/components/share-dialog";
import { LabelDots } from "@/components/label-dots";
import { LabelFilter } from "@/components/label-filter";
import { LabelPicker } from "@/components/label-picker";
import { MobileTreeDrawer } from "@/components/mobile-tree-drawer";
import { SearchResults } from "@/components/search-results";
import { usePreferences } from "@/lib/store/preferences";
import { formatFileSize } from "@/lib/utils";

interface BreadcrumbItem {
  id: string | null;
  name: string;
}

export default function DrivePage() {
  const prefs = usePreferences();

  const [nodes, setNodes] = useState<NodeData[]>([]);
  const [currentParentId, setCurrentParentId] = useState<string | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [viewMode, setViewMode] = useState<"list" | "grid">(prefs.defaultView);
  const [sortBy, setSortBy] = useState(prefs.defaultSortField);
  const [sortOrder, setSortOrder] = useState(prefs.defaultSortOrder);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<NodeData[] | null>(null);
  const [semanticMode, setSemanticMode] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [semanticResults, setSemanticResults] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // Labels
  const [labelFilters, setLabelFilters] = useState<string[]>([]);

  // UI state
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    node: NodeData;
  } | null>(null);
  const [detailNode, setDetailNode] = useState<NodeData | null>(null);
  const [previewNode, setPreviewNode] = useState<NodeData | null>(null);
  const [renameNode, setRenameNode] = useState<NodeData | null>(null);
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [labelPickerNode, setLabelPickerNode] = useState<{
    node: NodeData;
    x: number;
    y: number;
  } | null>(null);
  const [showTreeDrawer, setShowTreeDrawer] = useState(false);
  const [moveNode, setMoveNode] = useState<NodeData | null>(null);
  const [shareNode, setShareNode] = useState<NodeData | null>(null);

  // Sync view settings from prefs when loaded
  useEffect(() => {
    if (prefs.loaded) {
      setViewMode(prefs.defaultView);
      setSortBy(prefs.defaultSortField);
      setSortOrder(prefs.defaultSortOrder);
      if (prefs.lastFolderId) {
        navigateToFolder(prefs.lastFolderId);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.loaded]);

  const fetchNodes = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        sort: sortBy,
        order: sortOrder,
      });
      if (currentParentId) params.set("parentId", currentParentId);

      const res = await fetch(`/api/nodes?${params}`);
      let data: NodeData[] = await res.json();

      // Client-side label filtering
      if (labelFilters.length > 0) {
        data = data.filter((node) =>
          node.nodeLabels?.some((nl) =>
            labelFilters.includes(nl.label.id)
          )
        );
      }

      setNodes(data);
    } catch {
      console.error("Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, [currentParentId, sortBy, sortOrder, labelFilters]);

  useEffect(() => {
    fetchNodes();
  }, [fetchNodes]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults(null);
      setSemanticResults(null);
      return;
    }
    const timeout = setTimeout(async () => {
      const params = new URLSearchParams({ q: searchQuery });
      if (labelFilters.length > 0) {
        params.set("labels", labelFilters.join(","));
      }

      if (semanticMode) {
        const res = await fetch(`/api/search/semantic?${params}`);
        const data = await res.json();
        setSemanticResults(data);
        setSearchResults(null);
      } else {
        const res = await fetch(`/api/search?${params}`);
        const data = await res.json();
        setSearchResults(data);
        setSemanticResults(null);
      }
    }, 300);
    return () => clearTimeout(timeout);
  }, [searchQuery, labelFilters, semanticMode]);

  // Listen for tree navigation events
  useEffect(() => {
    function handleFolderChange() {
      const params = new URLSearchParams(window.location.search);
      const folderId = params.get("folder");
      navigateToFolder(folderId);
    }
    window.addEventListener("folderchange", handleFolderChange);
    window.addEventListener("popstate", handleFolderChange);
    return () => {
      window.removeEventListener("folderchange", handleFolderChange);
      window.removeEventListener("popstate", handleFolderChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function navigateToFolder(folderId: string | null) {
    setSearchQuery("");
    setSearchResults(null);
    setCurrentParentId(folderId);

    // Save to preferences
    prefs.setPreference("lastFolderId", folderId);

    if (folderId === null) {
      setBreadcrumbs([]);
      return;
    }

    const path: BreadcrumbItem[] = [];
    let id: string | null = folderId;
    while (id) {
      const response = await fetch(`/api/nodes/${id}`);
      const nodeData: NodeData = await response.json();
      path.unshift({ id: nodeData.id, name: nodeData.name });
      id = nodeData.parentId;
    }
    setBreadcrumbs(path);
  }

  function handleNodeClick(node: NodeData) {
    if (node.type === "folder") {
      navigateToFolder(node.id);
    } else {
      setPreviewNode(node);
    }
  }

  function handleContextMenu(e: React.MouseEvent, node: NodeData) {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, node });
  }

  async function handleAction(action: string, node: NodeData) {
    switch (action) {
      case "download":
        window.open(`/api/files/${node.id}/download`, "_blank");
        break;

      case "rename":
        setRenameNode(node);
        break;

      case "copy":
        await fetch(`/api/nodes/${node.id}/copy`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ parentId: currentParentId }),
        });
        fetchNodes();
        break;

      case "trash":
        await fetch(`/api/nodes/${node.id}/trash`, { method: "POST" });
        fetchNodes();
        break;

      case "toggle-favorite":
        await fetch(`/api/nodes/${node.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ favorite: !node.favorite }),
        });
        fetchNodes();
        if (detailNode?.id === node.id) {
          setDetailNode({ ...node, favorite: !node.favorite });
        }
        break;

      case "move":
        setMoveNode(node);
        break;

      case "share":
        setShareNode(node);
        break;

      case "labels":
        setLabelPickerNode({
          node,
          x: contextMenu?.x ?? 200,
          y: contextMenu?.y ?? 200,
        });
        break;

      case "details":
        setDetailNode(node);
        break;
    }
  }

  async function handleRename(newName: string) {
    if (!renameNode) return;
    await fetch(`/api/nodes/${renameNode.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName }),
    });
    setRenameNode(null);
    fetchNodes();
  }

  async function handleCreateFolder(name: string) {
    await fetch("/api/nodes/folder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, parentId: currentParentId }),
    });
    setShowNewFolder(false);
    fetchNodes();
  }

  function toggleSort(field: string) {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  }

  function getNodeLabels(node: NodeData) {
    return (node.nodeLabels || []).map((nl) => nl.label);
  }

  const displayNodes = searchResults ?? nodes;

  return (
    <div className="flex h-full" onDragOver={(e) => e.preventDefault()}>
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="border-b border-[var(--border)] p-4">
          <div className="flex items-center gap-2 mb-3">
            {/* Mobile tree button */}
            <button
              onClick={() => setShowTreeDrawer(true)}
              className="p-2 rounded-lg border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)] md:hidden"
              title="Dossiers"
            >
              <FolderTree className="w-5 h-5" />
            </button>

            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted-foreground)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={semanticMode ? "Recherche sémantique..." : "Rechercher..."}
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
              />
            </div>
            <button
              onClick={() => setSemanticMode(!semanticMode)}
              className={`p-2 rounded-lg border transition-colors ${
                semanticMode
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]"
                  : "border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]"
              }`}
              title={semanticMode ? "Recherche sémantique (activée)" : "Recherche sémantique (désactivée)"}
            >
              <Sparkles className="w-5 h-5" />
            </button>
            <button
              onClick={() =>
                document.getElementById("file-upload-input")?.click()
              }
              className="p-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90"
              title="Upload"
            >
              <Upload className="w-5 h-5" />
            </button>
            <button
              onClick={() => setShowNewFolder(true)}
              className="p-2 rounded-lg border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]"
              title="Nouveau dossier"
            >
              <FolderPlus className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <Breadcrumbs path={breadcrumbs} onNavigate={navigateToFolder} />
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => setViewMode("list")}
                className={`p-1.5 rounded ${viewMode === "list" ? "bg-[var(--muted)]" : ""}`}
              >
                <LayoutList className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded ${viewMode === "grid" ? "bg-[var(--muted)]" : ""}`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Label filter */}
          {prefs.labels.length > 0 && (
            <div className="mt-2">
              <LabelFilter
                labels={prefs.labels}
                activeFilters={labelFilters}
                onFilterChange={setLabelFilters}
              />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-4">
          {semanticMode && semanticResults ? (
            <SearchResults
              results={semanticResults.results || []}
              totalChunksScanned={semanticResults.totalChunksScanned || 0}
              timingMs={semanticResults.timingMs || 0}
              onResultClick={async (nodeId) => {
                const res = await fetch(`/api/nodes/${nodeId}`);
                const node = await res.json();
                setPreviewNode(node);
              }}
            />
          ) : loading ? (
            <div className="flex items-center justify-center h-40">
              <div className="animate-spin w-6 h-6 border-2 border-[var(--primary)] border-t-transparent rounded-full" />
            </div>
          ) : displayNodes.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-[var(--muted-foreground)]">
              <p className="text-sm">
                {searchQuery ? "Aucun résultat" : "Ce dossier est vide"}
              </p>
              {!searchQuery && (
                <p className="text-xs mt-1">
                  Glissez des fichiers ou cliquez sur Upload
                </p>
              )}
            </div>
          ) : viewMode === "list" ? (
            <div className="border border-[var(--border)] rounded-lg overflow-hidden">
              <div className="hidden md:grid grid-cols-[1fr_100px_120px_100px] gap-4 px-4 py-2 bg-[var(--muted)] text-xs font-medium text-[var(--muted-foreground)] uppercase">
                <button
                  className="flex items-center gap-1 text-left"
                  onClick={() => toggleSort("name")}
                >
                  Nom
                  {sortBy === "name" && <ArrowUpDown className="w-3 h-3" />}
                </button>
                <button
                  className="flex items-center gap-1"
                  onClick={() => toggleSort("size")}
                >
                  Taille
                  {sortBy === "size" && <ArrowUpDown className="w-3 h-3" />}
                </button>
                <button
                  className="flex items-center gap-1"
                  onClick={() => toggleSort("date")}
                >
                  Modifié
                  {sortBy === "date" && <ArrowUpDown className="w-3 h-3" />}
                </button>
                <span>Type</span>
              </div>

              {displayNodes.map((node) => (
                <div
                  key={node.id}
                  onClick={() => handleNodeClick(node)}
                  onContextMenu={(e) => handleContextMenu(e, node)}
                  className="grid grid-cols-[1fr] md:grid-cols-[1fr_100px_120px_100px] gap-4 px-4 py-3 border-t border-[var(--border)] hover:bg-[var(--muted)] cursor-pointer transition-colors items-center"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileIcon type={node.type} mimeType={node.mimeType} />
                    <span className="truncate text-sm text-[var(--foreground)]">
                      {node.name}
                    </span>
                    {node.favorite && (
                      <span className="text-yellow-500 text-xs">★</span>
                    )}
                    <LabelDots labels={getNodeLabels(node)} />
                  </div>
                  <span className="hidden md:block text-xs text-[var(--muted-foreground)]">
                    {node.type === "file" ? formatFileSize(node.size) : "—"}
                  </span>
                  <span className="hidden md:block text-xs text-[var(--muted-foreground)]">
                    {new Date(node.updatedAt).toLocaleDateString("fr-FR")}
                  </span>
                  <span className="hidden md:block text-xs text-[var(--muted-foreground)] truncate">
                    {node.type === "folder"
                      ? "Dossier"
                      : node.mimeType?.split("/")[1] || "fichier"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
              {displayNodes.map((node) => (
                <div
                  key={node.id}
                  onClick={() => handleNodeClick(node)}
                  onContextMenu={(e) => handleContextMenu(e, node)}
                  className="flex flex-col items-center p-3 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] cursor-pointer transition-colors"
                >
                  <FileIcon
                    type={node.type}
                    mimeType={node.mimeType}
                    className="w-10 h-10 mb-2"
                  />
                  <span className="text-xs text-center truncate w-full text-[var(--foreground)]">
                    {node.name}
                  </span>
                  <div className="flex items-center gap-1 mt-1">
                    {node.favorite && (
                      <span className="text-yellow-500 text-xs">★</span>
                    )}
                    <LabelDots labels={getNodeLabels(node)} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Detail panel */}
      {detailNode && (
        <DetailPanel
          node={detailNode}
          onClose={() => setDetailNode(null)}
          onToggleFavorite={(n) => handleAction("toggle-favorite", n)}
        />
      )}

      {/* Context menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          node={contextMenu.node}
          onClose={() => setContextMenu(null)}
          onAction={handleAction}
        />
      )}

      {/* Label picker */}
      {labelPickerNode && (
        <LabelPicker
          nodeId={labelPickerNode.node.id}
          currentLabels={getNodeLabels(labelPickerNode.node)}
          availableLabels={prefs.labels}
          onLabelsChange={() => fetchNodes()}
          onClose={() => setLabelPickerNode(null)}
          x={labelPickerNode.x}
          y={labelPickerNode.y}
        />
      )}

      {/* Preview modal */}
      {previewNode && (
        <PreviewModal
          node={previewNode}
          onClose={() => setPreviewNode(null)}
        />
      )}

      {/* Rename dialog */}
      {renameNode && (
        <RenameDialog
          currentName={renameNode.name}
          onRename={handleRename}
          onCancel={() => setRenameNode(null)}
        />
      )}

      {/* New folder dialog */}
      {showNewFolder && (
        <NewFolderDialog
          onSubmit={handleCreateFolder}
          onCancel={() => setShowNewFolder(false)}
        />
      )}

      {/* Move dialog */}
      {moveNode && (
        <MoveDialog
          nodeName={moveNode.name}
          nodeId={moveNode.id}
          currentParentId={moveNode.parentId}
          onMove={async (targetParentId) => {
            await fetch(`/api/nodes/${moveNode.id}/move`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ parentId: targetParentId }),
            });
            setMoveNode(null);
            fetchNodes();
          }}
          onCancel={() => setMoveNode(null)}
        />
      )}

      {/* Share dialog */}
      {shareNode && (
        <ShareDialog
          nodeId={shareNode.id}
          nodeName={shareNode.name}
          onClose={() => setShareNode(null)}
        />
      )}

      {/* Upload zone */}
      <UploadZone parentId={currentParentId} onUploadComplete={fetchNodes} />

      {/* Mobile tree drawer */}
      <MobileTreeDrawer
        isOpen={showTreeDrawer}
        onClose={() => setShowTreeDrawer(false)}
        currentFolderId={currentParentId}
        onNavigate={navigateToFolder}
      />
    </div>
  );
}
