"use client";

import { useState, useRef } from "react";
import {
  X,
  Upload,
  FileUp,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  FolderOpen,
  KeyRound,
  FileText,
  CreditCard,
} from "lucide-react";

interface ImportPreview {
  itemCount: number;
  folderCount: number;
  types: Record<string, number>;
}

interface VaultImportDialogProps {
  onClose: () => void;
  onImported: () => void;
}

export function VaultImportDialog({
  onClose,
  onImported,
}: VaultImportDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [parsedData, setParsedData] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (!selected) return;

    setFile(selected);
    setError("");
    setPreview(null);
    setParsedData(null);
    setLoading(true);

    try {
      const text = await selected.text();
      const data = JSON.parse(text);

      // Validate structure
      if (!data || typeof data !== "object") {
        throw new Error("Format invalide");
      }

      const items = Array.isArray(data.items) ? data.items : [];
      const folders = Array.isArray(data.folders) ? data.folders : [];

      // Count by type
      const types: Record<string, number> = {};
      for (const item of items) {
        const t = item.type || "unknown";
        types[t] = (types[t] || 0) + 1;
      }

      setPreview({
        itemCount: items.length,
        folderCount: folders.length,
        types,
      });
      setParsedData(data);
    } catch {
      setError(
        "Impossible de lire le fichier. Verifiez qu'il s'agit d'un export JSON valide."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleImport() {
    if (!parsedData) return;

    setImporting(true);
    setError("");

    try {
      const res = await fetch("/api/vault/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsedData),
      });

      if (!res.ok) {
        const result = await res.json().catch(() => ({}));
        throw new Error(result.error || "Import failed");
      }

      setSuccess(true);
      setTimeout(() => {
        onImported();
        onClose();
      }, 1500);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erreur lors de l'importation."
      );
    } finally {
      setImporting(false);
    }
  }

  const TYPE_ICONS: Record<string, typeof KeyRound> = {
    login: KeyRound,
    note: FileText,
    card: CreditCard,
  };

  const TYPE_LABELS: Record<string, string> = {
    login: "Identifiants",
    note: "Notes",
    card: "Cartes",
  };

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
            <Upload className="w-5 h-5 text-[var(--primary)]" />
            <h2 className="text-lg font-semibold text-[var(--foreground)]">
              Importer dans le coffre-fort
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
          {success ? (
            <div className="flex flex-col items-center py-6">
              <CheckCircle2 className="w-12 h-12 text-green-500 mb-3" />
              <p className="text-sm font-medium text-[var(--foreground)]">
                Importation reussie !
              </p>
              <p className="text-xs text-[var(--muted-foreground)] mt-1">
                {preview?.itemCount} elements importes
              </p>
            </div>
          ) : (
            <>
              {/* File input area */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-[var(--border)] rounded-lg p-6 text-center cursor-pointer hover:bg-[var(--muted)] transition-colors"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <FileUp className="w-8 h-8 text-[var(--muted-foreground)] mx-auto mb-2" />
                {file ? (
                  <div>
                    <p className="text-sm font-medium text-[var(--foreground)]">
                      {file.name}
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                      {(file.size / 1024).toFixed(1)} Ko
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm text-[var(--foreground)]">
                      Cliquez pour selectionner un fichier JSON
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)] mt-1">
                      Fichier d&apos;export du coffre-fort (.json)
                    </p>
                  </div>
                )}
              </div>

              {/* Loading state */}
              {loading && (
                <div className="flex items-center justify-center py-3">
                  <Loader2 className="w-5 h-5 animate-spin text-[var(--primary)]" />
                  <span className="ml-2 text-sm text-[var(--muted-foreground)]">
                    Analyse du fichier...
                  </span>
                </div>
              )}

              {/* Preview */}
              {preview && (
                <div className="rounded-lg border border-[var(--border)] p-3 space-y-3">
                  <p className="text-sm font-medium text-[var(--foreground)]">
                    Apercu de l&apos;importation
                  </p>

                  <div className="grid grid-cols-2 gap-2">
                    {/* Folders count */}
                    <div className="flex items-center gap-2 p-2 rounded-md bg-[var(--muted)]">
                      <FolderOpen className="w-4 h-4 text-[var(--muted-foreground)]" />
                      <div>
                        <p className="text-sm font-medium text-[var(--foreground)]">
                          {preview.folderCount}
                        </p>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          Dossiers
                        </p>
                      </div>
                    </div>

                    {/* Total items count */}
                    <div className="flex items-center gap-2 p-2 rounded-md bg-[var(--muted)]">
                      <KeyRound className="w-4 h-4 text-[var(--muted-foreground)]" />
                      <div>
                        <p className="text-sm font-medium text-[var(--foreground)]">
                          {preview.itemCount}
                        </p>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          Elements
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Type breakdown */}
                  {Object.keys(preview.types).length > 0 && (
                    <div className="space-y-1.5">
                      {Object.entries(preview.types).map(([type, count]) => {
                        const Icon = TYPE_ICONS[type] || FileText;
                        const label = TYPE_LABELS[type] || type;
                        return (
                          <div
                            key={type}
                            className="flex items-center justify-between text-sm"
                          >
                            <div className="flex items-center gap-2 text-[var(--muted-foreground)]">
                              <Icon className="w-3.5 h-3.5" />
                              <span>{label}</span>
                            </div>
                            <span className="text-[var(--foreground)] font-medium">
                              {count}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Warning */}
              {preview && (
                <div className="flex gap-3 rounded-lg p-3 bg-[var(--muted)]">
                  <AlertTriangle className="w-5 h-5 text-[var(--muted-foreground)] shrink-0 mt-0.5" />
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Les elements importes seront ajoutes a votre coffre-fort
                    existant. Les doublons ne seront pas detectes
                    automatiquement.
                  </p>
                </div>
              )}

              {/* Error */}
              {error && (
                <div className="text-sm rounded-lg p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400">
                  {error}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {!success && (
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
              onClick={handleImport}
              disabled={!preview || importing}
              className="flex-1 py-2.5 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {importing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Importation...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Importer
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
