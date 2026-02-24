"use client";

import { X } from "lucide-react";
import { SidebarTree } from "./sidebar-tree";

interface MobileTreeDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentFolderId: string | null;
  onNavigate: (folderId: string | null) => void;
}

export function MobileTreeDrawer({
  isOpen,
  onClose,
  currentFolderId,
  onNavigate,
}: MobileTreeDrawerProps) {
  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <div
        className={`fixed top-0 left-0 bottom-0 w-72 bg-[var(--card)] border-r border-[var(--border)] z-50 md:hidden transform transition-transform duration-200 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between p-3 border-b border-[var(--border)]">
          <h3 className="font-semibold text-sm text-[var(--foreground)]">
            Dossiers
          </h3>
          <button
            onClick={onClose}
            className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="h-[calc(100%-49px)]">
          <SidebarTree
            currentFolderId={currentFolderId}
            onNavigate={(id) => {
              onNavigate(id);
              onClose();
            }}
          />
        </div>
      </div>
    </>
  );
}
