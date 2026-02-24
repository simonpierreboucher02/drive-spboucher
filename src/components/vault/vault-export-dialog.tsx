"use client";

import { useState } from "react";
import {
  X,
  Download,
  AlertTriangle,
  Loader2,
  ShieldAlert,
} from "lucide-react";

interface VaultExportDialogProps {
  onClose: () => void;
}

export function VaultExportDialog({ onClose }: VaultExportDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleExport() {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/vault/export");
      if (!res.ok) throw new Error("Export failed");

      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `vault-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      onClose();
    } catch {
      setError("Erreur lors de l'exportation.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Dialog */}
      <div className="relative w-full max-w-md bg-[var(--card)] border border-[var(--border)] rounded-lg shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <Download className="w-5 h-5 text-[var(--primary)]" />
            <h2 className="text-lg font-semibold text-[var(--foreground)]">
              Exporter le coffre-fort
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4">
          {/* Warning */}
          <div className="flex gap-3 rounded-lg p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800">
            <ShieldAlert className="w-5 h-5 text-yellow-600 dark:text-yellow-400 shrink-0 mt-0.5" />
            <div className="text-sm text-yellow-700 dark:text-yellow-300">
              <p className="font-medium mb-1">Attention</p>
              <p>
                Le fichier exporte contient vos donnees chiffrees. Bien que les
                donnees sensibles restent chiffrees, le fichier contient la
                structure et les metadonnees de votre coffre-fort.
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-lg p-3 bg-[var(--muted)]">
            <AlertTriangle className="w-5 h-5 text-[var(--muted-foreground)] shrink-0 mt-0.5" />
            <p className="text-sm text-[var(--muted-foreground)]">
              Conservez ce fichier en lieu sur. Ne le partagez pas et ne le
              stockez pas dans un emplacement non securise.
            </p>
          </div>

          {error && (
            <div className="text-sm rounded-lg p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-4 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={loading}
            className="flex-1 py-2.5 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Exportation...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Telecharger
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
