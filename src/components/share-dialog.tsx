"use client";

import { useState, useEffect } from "react";
import {
  X,
  Link2,
  Copy,
  Check,
  Trash2,
  Loader2,
  Lock,
  Clock,
} from "lucide-react";

interface ShareLink {
  id: string;
  token: string;
  expiresAt: string | null;
  hasPassword: boolean;
  revokedAt: string | null;
  createdAt: string;
}

interface ShareDialogProps {
  nodeId: string;
  nodeName: string;
  onClose: () => void;
}

const EXPIRY_OPTIONS = [
  { value: "1h", label: "1 heure" },
  { value: "24h", label: "24 heures" },
  { value: "7d", label: "7 jours" },
  { value: "30d", label: "30 jours" },
  { value: "", label: "Jamais" },
] as const;

export function ShareDialog({ nodeId, nodeName, onClose }: ShareDialogProps) {
  const [links, setLinks] = useState<ShareLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [expiresIn, setExpiresIn] = useState<string>("7d");
  const [password, setPassword] = useState("");
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [newUrl, setNewUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchLinks();
  }, [nodeId]);

  async function fetchLinks() {
    setLoading(true);
    try {
      const res = await fetch(`/api/share?nodeId=${nodeId}`);
      const data = await res.json();
      setLinks(data.links || []);
    } catch {
      console.error("Erreur chargement liens");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate() {
    setCreating(true);
    try {
      const res = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nodeId,
          expiresIn: expiresIn || null,
          password: password || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setNewUrl(data.url);
        await navigator.clipboard.writeText(data.url);
        setCopiedToken(data.token);
        setTimeout(() => setCopiedToken(null), 3000);
        setPassword("");
        fetchLinks();
      }
    } catch {
      console.error("Erreur création lien");
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke(id: string) {
    await fetch(`/api/share?id=${id}`, { method: "DELETE" });
    fetchLinks();
  }

  async function handleCopy(token: string) {
    const url = `${window.location.origin}/share/${token}`;
    await navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 3000);
  }

  const activeLinks = links.filter((l) => !l.revokedAt);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl shadow-xl w-full max-w-md mx-4 max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <Link2 className="w-5 h-5 text-[var(--primary)]" />
            <h2 className="text-lg font-semibold text-[var(--foreground)]">
              Partager
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-[var(--muted)] text-[var(--muted-foreground)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex-1">
          <p className="text-sm text-[var(--muted-foreground)] mb-4 truncate">
            {nodeName}
          </p>

          {/* Create new link */}
          <div className="space-y-3 mb-6">
            <div>
              <label className="text-xs font-medium text-[var(--foreground)] mb-1 block">
                Expiration
              </label>
              <select
                value={expiresIn}
                onChange={(e) => setExpiresIn(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
              >
                {EXPIRY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--foreground)] mb-1 block">
                Mot de passe (optionnel)
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Laisser vide pour un accès libre"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
              />
            </div>

            <button
              onClick={handleCreate}
              disabled={creating}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-[var(--primary)] text-[var(--primary-foreground)] rounded-lg hover:opacity-90 disabled:opacity-50 text-sm font-medium"
            >
              {creating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Link2 className="w-4 h-4" />
              )}
              Créer le lien
            </button>
          </div>

          {/* New URL feedback */}
          {newUrl && (
            <div className="mb-4 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
              <p className="text-xs text-green-600 dark:text-green-400 mb-1 font-medium">
                Lien copié dans le presse-papier !
              </p>
              <p className="text-xs text-[var(--muted-foreground)] break-all">
                {newUrl}
              </p>
            </div>
          )}

          {/* Existing links */}
          {loading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="w-5 h-5 animate-spin text-[var(--muted-foreground)]" />
            </div>
          ) : activeLinks.length > 0 ? (
            <div>
              <h3 className="text-xs font-medium text-[var(--muted-foreground)] uppercase mb-2">
                Liens actifs ({activeLinks.length})
              </h3>
              <div className="space-y-2">
                {activeLinks.map((link) => {
                  const expired = link.expiresAt
                    ? new Date() > new Date(link.expiresAt)
                    : false;

                  return (
                    <div
                      key={link.id}
                      className="flex items-center gap-2 p-2 rounded-lg border border-[var(--border)] bg-[var(--background)]"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          {link.hasPassword && (
                            <Lock className="w-3 h-3 text-[var(--muted-foreground)] shrink-0" />
                          )}
                          {link.expiresAt && (
                            <Clock className="w-3 h-3 text-[var(--muted-foreground)] shrink-0" />
                          )}
                          <span
                            className={`text-xs truncate ${expired ? "text-red-500 line-through" : "text-[var(--foreground)]"}`}
                          >
                            {link.token.slice(0, 8)}...
                          </span>
                        </div>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {expired
                            ? "Expiré"
                            : link.expiresAt
                              ? `Expire le ${new Date(link.expiresAt).toLocaleDateString("fr-FR")}`
                              : "Pas d'expiration"}
                        </p>
                      </div>
                      <button
                        onClick={() => handleCopy(link.token)}
                        className="p-1.5 rounded hover:bg-[var(--muted)] text-[var(--muted-foreground)]"
                        title="Copier le lien"
                      >
                        {copiedToken === link.token ? (
                          <Check className="w-4 h-4 text-green-500" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        onClick={() => handleRevoke(link.id)}
                        className="p-1.5 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-red-500"
                        title="Révoquer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
