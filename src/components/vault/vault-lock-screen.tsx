"use client";

import { useState } from "react";
import { Shield, Eye, EyeOff, Loader2 } from "lucide-react";
import { useVault } from "@/lib/store/vault";

interface VaultLockScreenProps {
  onUnlock: () => void;
}

export function VaultLockScreen({ onUnlock }: VaultLockScreenProps) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const unlock = useVault((s) => s.unlock);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const ok = await unlock(password);
      if (ok) {
        onUnlock();
      } else {
        setError("Mot de passe maître incorrect");
      }
    } catch (err) {
      setError(
        err instanceof Error && err.message.includes("429")
          ? "Trop de tentatives. Réessayez dans 15 minutes."
          : "Erreur de déverrouillage"
      );
    } finally {
      setLoading(false);
      setPassword("");
    }
  }

  return (
    <div className="flex items-center justify-center min-h-[60vh] p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-6 w-full max-w-sm shadow-lg"
      >
        <div className="flex flex-col items-center mb-6">
          <div className="w-16 h-16 rounded-full bg-[var(--primary)]/10 flex items-center justify-center mb-3">
            <Shield className="w-8 h-8 text-[var(--primary)]" />
          </div>
          <h2 className="text-lg font-bold text-[var(--foreground)]">
            Coffre-fort verrouillé
          </h2>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">
            Entrez votre mot de passe maître
          </p>
        </div>

        {error && (
          <div className="text-sm rounded-lg p-3 mb-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        <div className="relative mb-4">
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mot de passe maître"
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

        <button
          type="submit"
          disabled={loading || !password}
          className="w-full py-2.5 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Déverrouillage...
            </>
          ) : (
            "Déverrouiller"
          )}
        </button>
      </form>
    </div>
  );
}
