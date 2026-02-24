"use client";

import { useState, useRef } from "react";
import {
  Settings,
  Clock,
  Lock,
  Download,
  Upload,
  Trash2,
  AlertTriangle,
  CheckCircle,
  Shield,
} from "lucide-react";
import { useVault } from "@/lib/store/vault";

const LOCK_TIMEOUT_OPTIONS = [
  { label: "1 minute", value: 1 },
  { label: "5 minutes", value: 5 },
  { label: "10 minutes", value: 10 },
  { label: "15 minutes", value: 15 },
  { label: "30 minutes", value: 30 },
  { label: "Jamais", value: 0 },
];

export default function VaultSettingsPage() {
  const { isUnlocked, lockTimeoutMinutes, setLockTimeout, lock } = useVault();

  // Change master password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Export/Import
  const [exportLoading, setExportLoading] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const [transferMessage, setTransferMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Danger zone
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteMessage, setDeleteMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  if (!isUnlocked) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-[var(--muted-foreground)] gap-3">
        <Shield className="w-12 h-12" />
        <p className="text-sm">Veuillez déverrouiller le coffre-fort pour accéder aux réglages.</p>
      </div>
    );
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMessage(null);

    if (newPassword.length < 8) {
      setPasswordMessage({
        type: "error",
        text: "Le nouveau mot de passe doit contenir au moins 8 caractères.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage({
        type: "error",
        text: "Les mots de passe ne correspondent pas.",
      });
      return;
    }

    setPasswordLoading(true);
    try {
      const res = await fetch("/api/vault/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        setPasswordMessage({ type: "error", text: data.error || "Erreur lors du changement." });
      } else {
        setPasswordMessage({
          type: "success",
          text: "Mot de passe maître changé avec succès. Le coffre-fort va se verrouiller.",
        });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        // Lock vault so user must re-authenticate with new password
        setTimeout(() => lock(), 2000);
      }
    } catch {
      setPasswordMessage({ type: "error", text: "Erreur serveur." });
    } finally {
      setPasswordLoading(false);
    }
  }

  async function handleExport() {
    setExportLoading(true);
    setTransferMessage(null);
    try {
      const res = await fetch("/api/vault/export");
      if (!res.ok) {
        const data = await res.json();
        setTransferMessage({ type: "error", text: data.error || "Erreur lors de l'export." });
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `vault-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setTransferMessage({ type: "success", text: "Export téléchargé avec succès." });
    } catch {
      setTransferMessage({ type: "error", text: "Erreur lors de l'export." });
    } finally {
      setExportLoading(false);
    }
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportLoading(true);
    setTransferMessage(null);
    try {
      const text = await file.text();
      const payload = JSON.parse(text);

      const res = await fetch("/api/vault/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setTransferMessage({ type: "error", text: data.error || "Erreur lors de l'import." });
      } else {
        setTransferMessage({
          type: "success",
          text: `Import réussi : ${data.imported ?? 0} élément(s) importé(s).`,
        });
        // Refresh vault items
        await useVault.getState().fetchItems();
        await useVault.getState().fetchFolders();
      }
    } catch {
      setTransferMessage({ type: "error", text: "Fichier invalide ou erreur de lecture." });
    } finally {
      setImportLoading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  async function handleDeleteAll() {
    if (deleteConfirmText !== "SUPPRIMER") return;

    setDeleteLoading(true);
    setDeleteMessage(null);
    try {
      const res = await fetch("/api/vault/reset", {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok) {
        setDeleteMessage({ type: "error", text: data.error || "Erreur lors de la suppression." });
      } else {
        setDeleteMessage({ type: "success", text: "Toutes les données du coffre-fort ont été supprimées." });
        setShowDeleteConfirm(false);
        setDeleteConfirmText("");
        // Lock and reset vault state
        setTimeout(() => {
          lock();
          window.location.reload();
        }, 1500);
      }
    } catch {
      setDeleteMessage({ type: "error", text: "Erreur serveur." });
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h1 className="text-xl font-bold text-[var(--foreground)] flex items-center gap-2 mb-6">
        <Settings className="w-6 h-6" />
        Réglages du coffre-fort
      </h1>

      {/* Auto-lock timeout */}
      <div className="border border-[var(--border)] rounded-lg p-4 mb-4">
        <h2 className="font-semibold text-[var(--foreground)] flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5" />
          Verrouillage automatique
        </h2>
        <p className="text-sm text-[var(--muted-foreground)] mb-3">
          Le coffre-fort se verrouille automatiquement après une période d&apos;inactivité.
        </p>
        <select
          value={lockTimeoutMinutes}
          onChange={(e) => setLockTimeout(Number(e.target.value))}
          className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
        >
          {LOCK_TIMEOUT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Change master password */}
      <div className="border border-[var(--border)] rounded-lg p-4 mb-4">
        <h2 className="font-semibold text-[var(--foreground)] flex items-center gap-2 mb-4">
          <Lock className="w-5 h-5" />
          Changer le mot de passe maître
        </h2>
        <p className="text-sm text-[var(--muted-foreground)] mb-3">
          Le mot de passe maître est utilisé pour chiffrer et déchiffrer vos données.
          Choisissez un mot de passe fort et unique.
        </p>

        {passwordMessage && (
          <div
            className={`flex items-center gap-2 text-sm rounded-lg p-3 mb-4 ${
              passwordMessage.type === "success"
                ? "bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400"
                : "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400"
            }`}
          >
            {passwordMessage.type === "success" ? (
              <CheckCircle className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            {passwordMessage.text}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-3">
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Mot de passe maître actuel"
            className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
            required
          />
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Nouveau mot de passe maître (min. 8 caractères)"
            className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
            required
            minLength={8}
          />
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirmer le nouveau mot de passe maître"
            className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
            required
            minLength={8}
          />
          <button
            type="submit"
            disabled={passwordLoading}
            className="px-4 py-2 text-sm rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] disabled:opacity-50"
          >
            {passwordLoading ? "Changement..." : "Changer le mot de passe maître"}
          </button>
        </form>
      </div>

      {/* Export / Import */}
      <div className="border border-[var(--border)] rounded-lg p-4 mb-4">
        <h2 className="font-semibold text-[var(--foreground)] flex items-center gap-2 mb-4">
          <Download className="w-5 h-5" />
          Exporter / Importer
        </h2>
        <p className="text-sm text-[var(--muted-foreground)] mb-3">
          Exportez vos données chiffrées au format JSON pour sauvegarde ou migration.
          L&apos;import restaure les éléments depuis un fichier exporté.
        </p>

        {transferMessage && (
          <div
            className={`flex items-center gap-2 text-sm rounded-lg p-3 mb-4 ${
              transferMessage.type === "success"
                ? "bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400"
                : "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400"
            }`}
          >
            {transferMessage.type === "success" ? (
              <CheckCircle className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            {transferMessage.text}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleExport}
            disabled={exportLoading}
            className="flex items-center justify-center gap-2 px-4 py-2 text-sm rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {exportLoading ? "Export en cours..." : "Exporter le coffre-fort"}
          </button>

          <div className="relative">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImport}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              disabled={importLoading}
            />
            <button
              disabled={importLoading}
              className="flex items-center justify-center gap-2 px-4 py-2 text-sm rounded-lg border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)] disabled:opacity-50 w-full"
            >
              <Upload className="w-4 h-4" />
              {importLoading ? "Import en cours..." : "Importer un fichier"}
            </button>
          </div>
        </div>
      </div>

      {/* Danger zone */}
      <div className="border border-[var(--destructive)] rounded-lg p-4 mb-4">
        <h2 className="font-semibold text-[var(--destructive)] flex items-center gap-2 mb-4">
          <Trash2 className="w-5 h-5" />
          Zone dangereuse
        </h2>
        <p className="text-sm text-[var(--muted-foreground)] mb-3">
          Supprimer toutes les données du coffre-fort de manière irréversible.
          Cette action efface tous les mots de passe, notes et dossiers chiffrés.
        </p>

        {deleteMessage && (
          <div
            className={`flex items-center gap-2 text-sm rounded-lg p-3 mb-4 ${
              deleteMessage.type === "success"
                ? "bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400"
                : "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400"
            }`}
          >
            {deleteMessage.type === "success" ? (
              <CheckCircle className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            {deleteMessage.text}
          </div>
        )}

        {!showDeleteConfirm ? (
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="flex items-center gap-2 px-4 py-2 text-sm rounded-lg text-[var(--destructive)] border border-[var(--destructive)] hover:bg-[var(--destructive)] hover:text-white transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Supprimer toutes les données du coffre-fort
          </button>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-900/20">
              <AlertTriangle className="w-5 h-5 text-[var(--destructive)] shrink-0" />
              <p className="text-sm text-[var(--destructive)]">
                Cette action est irréversible. Tapez <strong>SUPPRIMER</strong> pour confirmer.
              </p>
            </div>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="Tapez SUPPRIMER"
              className="w-full px-3 py-2 rounded-lg border border-[var(--destructive)] bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--destructive)]"
            />
            <div className="flex gap-2">
              <button
                onClick={handleDeleteAll}
                disabled={deleteConfirmText !== "SUPPRIMER" || deleteLoading}
                className="px-4 py-2 text-sm rounded-lg bg-[var(--destructive)] text-white disabled:opacity-50"
              >
                {deleteLoading ? "Suppression..." : "Confirmer la suppression"}
              </button>
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeleteConfirmText("");
                }}
                className="px-4 py-2 text-sm rounded-lg border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]"
              >
                Annuler
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
