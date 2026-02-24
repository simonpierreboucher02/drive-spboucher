const LIGHT_VARS: Record<string, string> = {
  "--background": "#ffffff",
  "--foreground": "#0a0a0a",
  "--card": "#ffffff",
  "--card-foreground": "#0a0a0a",
  "--popover": "#ffffff",
  "--popover-foreground": "#0a0a0a",
  "--primary-foreground": "#ffffff",
  "--secondary": "#f1f5f9",
  "--secondary-foreground": "#0f172a",
  "--muted": "#f1f5f9",
  "--muted-foreground": "#64748b",
  "--accent": "#f1f5f9",
  "--accent-foreground": "#0f172a",
  "--destructive": "#ef4444",
  "--destructive-foreground": "#ffffff",
  "--border": "#e2e8f0",
  "--input": "#e2e8f0",
};

const DARK_VARS: Record<string, string> = {
  "--background": "#0a0a0a",
  "--foreground": "#f8fafc",
  "--card": "#1e293b",
  "--card-foreground": "#f8fafc",
  "--popover": "#1e293b",
  "--popover-foreground": "#f8fafc",
  "--primary-foreground": "#ffffff",
  "--secondary": "#1e293b",
  "--secondary-foreground": "#f8fafc",
  "--muted": "#1e293b",
  "--muted-foreground": "#94a3b8",
  "--accent": "#1e293b",
  "--accent-foreground": "#f8fafc",
  "--destructive": "#dc2626",
  "--destructive-foreground": "#ffffff",
  "--border": "#334155",
  "--input": "#334155",
};

export function applyTheme(
  theme: "light" | "dark" | "system",
  accentColor: string
) {
  const root = document.documentElement;

  let effective: "light" | "dark" = theme === "system"
    ? window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light"
    : theme;

  root.setAttribute("data-theme", effective);
  localStorage.setItem("drive-theme", effective);

  const vars = effective === "dark" ? DARK_VARS : LIGHT_VARS;
  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }

  root.style.setProperty("--primary", accentColor);
  root.style.setProperty("--ring", accentColor);
}

export function applyDensity(density: "compact" | "comfortable") {
  const root = document.documentElement;
  if (density === "compact") {
    root.style.setProperty("--row-py", "0.375rem");
  } else {
    root.style.setProperty("--row-py", "0.75rem");
  }
}
