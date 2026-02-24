"use client";

import { Suspense } from "react";
import { Sidebar, BottomNav } from "@/components/sidebar";

export default function DriveLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen overflow-hidden">
      <Suspense>
        <Sidebar />
      </Suspense>
      <main className="flex-1 overflow-auto pb-16 md:pb-0">{children}</main>
      <BottomNav />
    </div>
  );
}
