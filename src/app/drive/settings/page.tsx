"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Settings, Lock, LogOut, Server, HardDrive, Palette, Tag, Brain } from "lucide-react";
import { usePreferences } from "@/lib/store/preferences";
import { ThemeSettings } from "@/components/theme-settings";
import { LabelsManager } from "@/components/labels-manager";

export default function SettingsPage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  const prefs = usePreferences();

  // Semantic search stats
  const [indexStats, setIndexStats] = useState<{
    indexed: number;
    totalChunks: number;
    pending: number;
    failed: number;
    totalFiles: number;
  } | null>(null);
  const [indexing, setIndexing] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/search/index?stats=true");
      const data = await res.json();
      setIndexStats(data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Poll while indexing
  useEffect(() => {
    if (!indexing && (!indexStats || indexStats.pending === 0)) return;
    const interval = setInterval(async () => {
      await fetchStats();
    }, 2000);
    return () => clearInterval(interval);
  }, [indexing, indexStats?.pending, fetchStats]);

  // Stop polling state when pending reaches 0
  useEffect(() => {
    if (indexing && indexStats && indexStats.pending === 0) {
      setIndexing(false);
    }
  }, [indexing, indexStats]);

  async function handleIndexAll() {
    setIndexing(true);
    try {
      await fetch("/api/search/index", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      });
      await fetchStats();
    } catch {
      setIndexing(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    if (newPassword !== confirmPassword) {
      setMessage({ type: "error", text: "Les mots de passe ne correspondent pas." });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage({ type: "error", text: data.error });
      } else {
        setMessage({
          type: "success",
          text: "Mot de passe changé avec succès.",
        });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch {
      setMessage({ type: "error", text: "Erreur serveur." });
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h1 className="text-xl font-bold text-[var(--foreground)] flex items-center gap-2 mb-6">
        <Settings className="w-6 h-6" />
        Réglages
      </h1>

      {/* Appearance */}
      <div className="border border-[var(--border)] rounded-lg p-4 mb-4">
        <h2 className="font-semibold text-[var(--foreground)] flex items-center gap-2 mb-4">
          <Palette className="w-5 h-5" />
          Apparence
        </h2>
        <ThemeSettings
          theme={prefs.theme}
          accentColor={prefs.accentColor}
          density={prefs.density}
          onThemeChange={(t) => prefs.setPreference("theme", t)}
          onAccentChange={(c) => prefs.setPreference("accentColor", c)}
          onDensityChange={(d) => prefs.setPreference("density", d)}
        />
      </div>

      {/* Labels */}
      <div className="border border-[var(--border)] rounded-lg p-4 mb-4">
        <h2 className="font-semibold text-[var(--foreground)] flex items-center gap-2 mb-4">
          <Tag className="w-5 h-5" />
          Pastilles (Labels)
        </h2>
        <LabelsManager
          labels={prefs.labels}
          onLabelsChange={(labels) => prefs.setLabels(labels)}
        />
      </div>

      {/* Semantic search */}
      <div className="border border-[var(--border)] rounded-lg p-4 mb-4">
        <h2 className="font-semibold text-[var(--foreground)] flex items-center gap-2 mb-4">
          <Brain className="w-5 h-5" />
          Recherche sémantique
        </h2>

        {indexStats && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-[var(--muted)] rounded-lg p-3">
                <p className="text-[var(--muted-foreground)]">Fichiers indexés</p>
                <p className="text-lg font-semibold text-[var(--foreground)]">
                  {indexStats.indexed} / {indexStats.totalFiles}
                </p>
              </div>
              <div className="bg-[var(--muted)] rounded-lg p-3">
                <p className="text-[var(--muted-foreground)]">Chunks totaux</p>
                <p className="text-lg font-semibold text-[var(--foreground)]">
                  {indexStats.totalChunks}
                </p>
              </div>
            </div>

            {(indexStats.pending > 0 || indexing) && (
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="animate-spin w-4 h-4 border-2 border-[var(--primary)] border-t-transparent rounded-full" />
                  <span className="text-sm text-[var(--muted-foreground)]">
                    {indexStats.pending} job{indexStats.pending > 1 ? "s" : ""} en cours...
                  </span>
                </div>
                <div className="w-full bg-[var(--muted)] rounded-full h-2">
                  <div
                    className="bg-[var(--primary)] h-2 rounded-full transition-all"
                    style={{
                      width: `${indexStats.totalFiles > 0 ? Math.round((indexStats.indexed / indexStats.totalFiles) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {indexStats.failed > 0 && (
              <p className="text-sm text-red-500">
                {indexStats.failed} job{indexStats.failed > 1 ? "s" : ""} en erreur
              </p>
            )}

            <button
              onClick={handleIndexAll}
              disabled={indexing || indexStats.pending > 0}
              className="px-4 py-2 text-sm rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] disabled:opacity-50"
            >
              {indexing || indexStats.pending > 0 ? "Indexation en cours..." : "Indexer tout le drive"}
            </button>
          </div>
        )}
      </div>

      {/* Change password */}
      <div className="border border-[var(--border)] rounded-lg p-4 mb-4">
        <h2 className="font-semibold text-[var(--foreground)] flex items-center gap-2 mb-4">
          <Lock className="w-5 h-5" />
          Changer le mot de passe
        </h2>

        {message && (
          <div
            className={`text-sm rounded-lg p-3 mb-4 ${
              message.type === "success"
                ? "bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400"
                : "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400"
            }`}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-3">
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Mot de passe actuel"
            className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
            required
          />
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Nouveau mot de passe (min. 6 caractères)"
            className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
            required
            minLength={6}
          />
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirmer le nouveau mot de passe"
            className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
            required
            minLength={6}
          />
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 text-sm rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] disabled:opacity-50"
          >
            {loading ? "Changement..." : "Changer le mot de passe"}
          </button>
        </form>
      </div>

      {/* WebDAV info */}
      <div className="border border-[var(--border)] rounded-lg p-4 mb-4">
        <h2 className="font-semibold text-[var(--foreground)] flex items-center gap-2 mb-3">
          <Server className="w-5 h-5" />
          Accès WebDAV (Finder)
        </h2>
        <div className="space-y-2 text-sm text-[var(--muted-foreground)]">
          <p>Pour accéder à vos fichiers depuis le Finder :</p>
          <ol className="list-decimal list-inside space-y-1">
            <li>Ouvrez le Finder et appuyez sur <kbd className="px-1.5 py-0.5 rounded bg-[var(--muted)] text-xs font-mono">⌘K</kbd></li>
            <li>Entrez : <code className="px-1.5 py-0.5 rounded bg-[var(--muted)] text-xs font-mono">http://localhost:3000/dav</code></li>
            <li>Username : <strong>admin</strong></li>
            <li>Password : votre mot de passe</li>
          </ol>
        </div>
      </div>

      {/* Sync info */}
      <div className="border border-[var(--border)] rounded-lg p-4 mb-4">
        <h2 className="font-semibold text-[var(--foreground)] flex items-center gap-2 mb-3">
          <HardDrive className="w-5 h-5" />
          Synchronisation (rclone)
        </h2>
        <div className="space-y-2 text-sm text-[var(--muted-foreground)]">
          <p>Pour synchroniser vos fichiers :</p>
          <div className="bg-[var(--muted)] rounded-lg p-3 font-mono text-xs overflow-x-auto">
            <p>rclone config</p>
            <p># Type: webdav | URL: http://localhost:3000/dav</p>
            <p># User: admin | Password: votre mot de passe</p>
            <br />
            <p>rclone sync ~/MonDrive drivewebdav:/ --progress</p>
          </div>
        </div>
      </div>

      {/* Logout */}
      <button
        onClick={handleLogout}
        className="flex items-center gap-2 px-4 py-2 text-sm rounded-lg text-[var(--destructive)] border border-[var(--destructive)] hover:bg-[var(--destructive)] hover:text-white transition-colors"
      >
        <LogOut className="w-4 h-4" />
        Se déconnecter
      </button>
    </div>
  );
}
