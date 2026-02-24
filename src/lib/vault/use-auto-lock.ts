"use client";

import { useEffect } from "react";
import { useVault } from "@/lib/store/vault";

export function useAutoLock() {
  const isUnlocked = useVault((s) => s.isUnlocked);
  const lock = useVault((s) => s.lock);
  const lockTimeoutMinutes = useVault((s) => s.lockTimeoutMinutes);

  useEffect(() => {
    if (!isUnlocked) return;

    let lastActivity = Date.now();

    const resetTimer = () => {
      lastActivity = Date.now();
    };

    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    events.forEach((e) =>
      document.addEventListener(e, resetTimer, { passive: true })
    );

    // Check every 30 seconds
    const interval = setInterval(() => {
      if (lockTimeoutMinutes <= 0) return; // 0 = never auto-lock
      const timeout = lockTimeoutMinutes * 60 * 1000;
      if (Date.now() - lastActivity > timeout) {
        lock();
      }
    }, 30000);

    // Lock when tab becomes hidden
    const handleVisibility = () => {
      if (document.hidden && lockTimeoutMinutes > 0) {
        lock();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      events.forEach((e) => document.removeEventListener(e, resetTimer));
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [isUnlocked, lock, lockTimeoutMinutes]);
}
