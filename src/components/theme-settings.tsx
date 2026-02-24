"use client";

import { Sun, Moon, Monitor } from "lucide-react";
import { cn } from "@/lib/utils";

interface ThemeSettingsProps {
  theme: "light" | "dark" | "system";
  accentColor: string;
  density: "compact" | "comfortable";
  onThemeChange: (theme: "light" | "dark" | "system") => void;
  onAccentChange: (color: string) => void;
  onDensityChange: (density: "compact" | "comfortable") => void;
}

const ACCENT_PRESETS = [
  { color: "#2563eb", name: "Bleu" },
  { color: "#8b5cf6", name: "Violet" },
  { color: "#ec4899", name: "Rose" },
  { color: "#ef4444", name: "Rouge" },
  { color: "#f97316", name: "Orange" },
  { color: "#22c55e", name: "Vert" },
  { color: "#14b8a6", name: "Teal" },
];

const THEME_OPTIONS = [
  { value: "light" as const, label: "Clair", icon: Sun },
  { value: "dark" as const, label: "Sombre", icon: Moon },
  { value: "system" as const, label: "Système", icon: Monitor },
];

export function ThemeSettings({
  theme,
  accentColor,
  density,
  onThemeChange,
  onAccentChange,
  onDensityChange,
}: ThemeSettingsProps) {
  return (
    <div className="space-y-5">
      {/* Theme mode */}
      <div>
        <label className="text-sm text-[var(--muted-foreground)] mb-2 block">
          Mode
        </label>
        <div className="flex gap-2">
          {THEME_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => onThemeChange(opt.value)}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-colors flex-1 justify-center",
                theme === opt.value
                  ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]"
                  : "border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]"
              )}
            >
              <opt.icon className="w-4 h-4" />
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Accent color */}
      <div>
        <label className="text-sm text-[var(--muted-foreground)] mb-2 block">
          Couleur d&apos;accent
        </label>
        <div className="flex items-center gap-2">
          {ACCENT_PRESETS.map((preset) => (
            <button
              key={preset.color}
              onClick={() => onAccentChange(preset.color)}
              title={preset.name}
              className="w-8 h-8 rounded-full border-2 transition-transform"
              style={{
                backgroundColor: preset.color,
                borderColor:
                  accentColor === preset.color
                    ? "var(--foreground)"
                    : "transparent",
                transform:
                  accentColor === preset.color ? "scale(1.15)" : "scale(1)",
              }}
            />
          ))}
          <input
            type="color"
            value={accentColor}
            onChange={(e) => onAccentChange(e.target.value)}
            className="w-8 h-8 rounded cursor-pointer border-0"
            title="Couleur personnalisée"
          />
        </div>
      </div>

      {/* Density */}
      <div>
        <label className="text-sm text-[var(--muted-foreground)] mb-2 block">
          Densité
        </label>
        <div className="flex gap-2">
          <button
            onClick={() => onDensityChange("comfortable")}
            className={cn(
              "flex-1 px-3 py-2 rounded-lg border text-sm transition-colors",
              density === "comfortable"
                ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]"
                : "border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]"
            )}
          >
            Confortable
          </button>
          <button
            onClick={() => onDensityChange("compact")}
            className={cn(
              "flex-1 px-3 py-2 rounded-lg border text-sm transition-colors",
              density === "compact"
                ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]"
                : "border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]"
            )}
          >
            Compact
          </button>
        </div>
      </div>
    </div>
  );
}
