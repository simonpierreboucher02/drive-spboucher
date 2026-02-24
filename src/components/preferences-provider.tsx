"use client";

import { useEffect } from "react";
import { usePreferences } from "@/lib/store/preferences";
import { applyTheme, applyDensity } from "@/lib/theme";

export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { loaded, loadFromServer, theme, accentColor, density } =
    usePreferences();

  useEffect(() => {
    loadFromServer();
  }, [loadFromServer]);

  useEffect(() => {
    if (!loaded) return;
    applyTheme(theme, accentColor);
  }, [loaded, theme, accentColor]);

  useEffect(() => {
    if (!loaded) return;
    applyDensity(density);
  }, [loaded, density]);

  // Listen for system theme changes
  useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => applyTheme("system", accentColor);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [theme, accentColor]);

  return <>{children}</>;
}
