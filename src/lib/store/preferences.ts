import { create } from "zustand";

export interface LabelData {
  id: string;
  name: string;
  color: string;
  sortOrder: number;
}

interface PreferencesState {
  theme: "light" | "dark" | "system";
  accentColor: string;
  density: "compact" | "comfortable";
  defaultView: "list" | "grid";
  defaultSortField: string;
  defaultSortOrder: string;
  lastFolderId: string | null;
  expandedNodes: string[];
  thumbnailSize: "small" | "medium" | "large";
  visibleColumns: string[];
  labels: LabelData[];
  loaded: boolean;

  loadFromServer: () => Promise<void>;
  syncToServer: (updates: Record<string, unknown>) => Promise<void>;
  setPreference: <K extends keyof PreferencesState>(
    key: K,
    value: PreferencesState[K]
  ) => void;
  setLabels: (labels: LabelData[]) => void;
}

let syncTimeout: ReturnType<typeof setTimeout> | null = null;

export const usePreferences = create<PreferencesState>((set, get) => ({
  theme: "system",
  accentColor: "#2563eb",
  density: "comfortable",
  defaultView: "list",
  defaultSortField: "name",
  defaultSortOrder: "asc",
  lastFolderId: null,
  expandedNodes: [],
  thumbnailSize: "medium",
  visibleColumns: ["name", "size", "date", "type"],
  labels: [],
  loaded: false,

  loadFromServer: async () => {
    try {
      const [prefsRes, labelsRes] = await Promise.all([
        fetch("/api/preferences"),
        fetch("/api/labels"),
      ]);
      if (!prefsRes.ok || !labelsRes.ok) return;

      const prefs = await prefsRes.json();
      const labels = await labelsRes.json();

      set({
        theme: prefs.theme || "system",
        accentColor: prefs.accentColor || "#2563eb",
        density: prefs.density || "comfortable",
        defaultView: prefs.defaultView || "list",
        defaultSortField: prefs.defaultSortField || "name",
        defaultSortOrder: prefs.defaultSortOrder || "asc",
        lastFolderId: prefs.lastFolderId || null,
        expandedNodes: safeParseJSON(prefs.expandedNodes, []),
        thumbnailSize: prefs.thumbnailSize || "medium",
        visibleColumns: safeParseJSON(prefs.visibleColumns, [
          "name",
          "size",
          "date",
          "type",
        ]),
        labels,
        loaded: true,
      });
    } catch {
      set({ loaded: true });
    }
  },

  syncToServer: async (updates) => {
    if (syncTimeout) clearTimeout(syncTimeout);
    syncTimeout = setTimeout(async () => {
      try {
        await fetch("/api/preferences", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });
      } catch {
        // Silent fail
      }
    }, 500);
  },

  setPreference: (key, value) => {
    set({ [key]: value } as Partial<PreferencesState>);
    const serverValue =
      Array.isArray(value) ? JSON.stringify(value) : value;
    get().syncToServer({ [key]: serverValue });
  },

  setLabels: (labels) => set({ labels }),
}));

function safeParseJSON<T>(value: string | undefined | null, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}
