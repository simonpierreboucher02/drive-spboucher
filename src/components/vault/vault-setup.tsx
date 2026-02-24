"use client";

import { useState } from "react";
import { ShieldCheck, Eye, EyeOff, Loader2, AlertTriangle } from "lucide-react";
import { useVault } from "@/lib/store/vault";
import { PasswordStrength } from "./password-strength";

interface VaultSetupProps {
  onComplete: () => void;
}

export function VaultSetup({ onComplete }: VaultSetupProps) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const setup = useVault((s) => s.setup);

  const passwordsMatch = password === confirm;
  const passwordLongEnough = password.length >= 8;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!passwordLongEnough) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    if (!passwordsMatch) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);
    try {
      await setup(password);
      onComplete();
    } catch {
      setError("Erreur lors de la création du coffre-fort.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center justify-center min-h-[60vh] p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-6 w-full max-w-md shadow-lg"
      >
        <div className="flex flex-col items-center mb-6">
          <div className="w-16 h-16 rounded-full bg-[var(--primary)]/10 flex items-center justify-center mb-3">
            <ShieldCheck className="w-8 h-8 text-[var(--primary)]" />
          </div>
          <h2 className="text-lg font-bold text-[var(--foreground)]">
            Créer le coffre-fort
          </h2>
          <p className="text-sm text-[var(--muted-foreground)] mt-1 text-center">
            Choisissez un mot de passe maître pour protéger vos données
          </p>
        </div>

        {/* Warning notice */}
        <div className="flex gap-3 rounded-lg p-3 mb-5 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800">
          <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 shrink-0 mt-0.5" />
          <div className="text-sm text-yellow-700 dark:text-yellow-300">
            <p className="font-medium mb-1">Important</p>
            <p>
              Ce mot de passe maître ne peut pas être récupéré. Si vous le
              perdez, toutes les données chiffrées seront inaccessibles.
            </p>
          </div>
        </div>

        {error && (
          <div className="text-sm rounded-lg p-3 mb-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {/* Master password field */}
        <div className="mb-3">
          <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
            Mot de passe maître
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 caractères"
              className="w-full px-3 py-2.5 pr-10 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
              required
              autoFocus
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
          {password && (
            <div className="mt-2">
              <PasswordStrength password={password} />
            </div>
          )}
        </div>

        {/* Confirm password field */}
        <div className="mb-5">
          <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
            Confirmer le mot de passe
          </label>
          <div className="relative">
            <input
              type={showConfirm ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Ressaisissez le mot de passe"
              className={`w-full px-3 py-2.5 pr-10 rounded-lg border bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)] ${
                confirm && !passwordsMatch
                  ? "border-red-400 dark:border-red-600"
                  : "border-[var(--border)]"
              }`}
              required
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            >
              {showConfirm ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
          {confirm && !passwordsMatch && (
            <p className="text-xs text-red-500 mt-1">
              Les mots de passe ne correspondent pas
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading || !password || !confirm || !passwordsMatch || !passwordLongEnough}
          className="w-full py-2.5 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Création en cours...
            </>
          ) : (
            "Créer le coffre-fort"
          )}
        </button>
      </form>
    </div>
  );
}
