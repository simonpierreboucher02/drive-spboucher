"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  FolderOpen,
  Clock,
  Star,
  Trash2,
  Settings,
  HardDrive,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SidebarTree } from "./sidebar-tree";

const navItems = [
  { href: "/drive", label: "Fichiers", icon: FolderOpen },
  { href: "/drive/recent", label: "Récents", icon: Clock },
  { href: "/drive/favorites", label: "Favoris", icon: Star },
  { href: "/drive/trash", label: "Corbeille", icon: Trash2 },
  { href: "/drive/settings", label: "Réglages", icon: Settings },
  { href: "/vault", label: "Coffre-fort", icon: Shield },
];

export function Sidebar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentFolderId = searchParams.get("folder") || null;

  return (
    <aside className="hidden md:flex md:flex-col w-60 border-r border-[var(--border)] bg-[var(--card)] h-full">
      <div className="p-4 border-b border-[var(--border)]">
        <Link href="/drive" className="flex items-center gap-2">
          <HardDrive className="w-6 h-6 text-[var(--primary)]" />
          <span className="font-bold text-lg text-[var(--foreground)]">
            Mon Drive
          </span>
        </Link>
      </div>
      <nav className="p-2">
        {navItems.map((item) => {
          const isActive =
            item.href === "/drive"
              ? pathname === "/drive"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors mb-0.5",
                isActive
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "text-[var(--foreground)] hover:bg-[var(--muted)]"
              )}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      {pathname === "/drive" && (
        <div className="border-t border-[var(--border)] flex-1 overflow-y-auto">
          <SidebarTree
            currentFolderId={currentFolderId}
            onNavigate={(id) => {
              const url = id ? `/drive?folder=${id}` : "/drive";
              window.history.pushState({}, "", url);
              window.dispatchEvent(new Event("folderchange"));
            }}
          />
        </div>
      )}
    </aside>
  );
}

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 border-t border-[var(--border)] bg-[var(--card)] z-50">
      <div className="flex justify-around">
        {navItems.map((item) => {
          const isActive =
            item.href === "/drive"
              ? pathname === "/drive"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center py-2 px-3 text-xs transition-colors",
                isActive
                  ? "text-[var(--primary)]"
                  : "text-[var(--muted-foreground)]"
              )}
            >
              <item.icon className="w-5 h-5 mb-1" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
