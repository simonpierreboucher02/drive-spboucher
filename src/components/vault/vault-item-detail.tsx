"use client";

import { useState, useEffect, useCallback } from "react";
import {
  X,
  Eye,
  EyeOff,
  Copy,
  Check,
  KeyRound,
  FileText,
  CreditCard,
  Star,
  StarOff,
  Pencil,
  Trash2,
  ExternalLink,
  Clock,
  Loader2,
} from "lucide-react";
import { useVault, type VaultItemMeta, type DecryptedVaultItem } from "@/lib/store/vault";
import { secureCopy } from "@/lib/vault/clipboard";

interface VaultItemDetailProps {
  item: VaultItemMeta;
  onClose: () => void;
  onEdit: (decrypted: DecryptedVaultItem) => void;
  onDelete: (id: string) => void;
}

type CopiedField = string | null;

const TYPE_ICONS: Record<string, typeof KeyRound> = {
  login: KeyRound,
  note: FileText,
  card: CreditCard,
};

export function VaultItemDetail({
  item,
  onClose,
  onEdit,
  onDelete,
}: VaultItemDetailProps) {
  const getDecryptedItem = useVault((s) => s.getDecryptedItem);
  const toggleFavorite = useVault((s) => s.toggleFavorite);

  const [decrypted, setDecrypted] = useState<DecryptedVaultItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [visibleFields, setVisibleFields] = useState<Record<string, boolean>>(
    {}
  );
  const [copiedField, setCopiedField] = useState<CopiedField>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadItem = useCallback(async () => {
    setLoading(true);
    const result = await getDecryptedItem(item.id);
    setDecrypted(result);
    setLoading(false);
  }, [item.id, getDecryptedItem]);

  useEffect(() => {
    loadItem();
  }, [loadItem]);

  function toggleFieldVisibility(field: string) {
    setVisibleFields((prev) => ({ ...prev, [field]: !prev[field] }));
  }

  async function handleCopy(field: string, value: string) {
    const ok = await secureCopy(value);
    if (ok) {
      setCopiedField(field);
      setToastMessage("Copie ! Efface dans 20s");
      setTimeout(() => setCopiedField(null), 2000);
      setTimeout(() => setToastMessage(null), 3000);
    }
  }

  function maskValue(value: string): string {
    return "\u2022".repeat(Math.min(value.length, 20));
  }

  const Icon = TYPE_ICONS[item.type] || FileText;

  return (
    <div className="fixed inset-0 z-40 md:relative md:inset-auto md:z-auto">
      {/* Backdrop for mobile */}
      <div
        className="absolute inset-0 bg-black/50 md:hidden"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="absolute bottom-0 left-0 right-0 md:relative md:bottom-auto md:left-auto md:right-auto bg-[var(--card)] border-t md:border-t-0 md:border-l border-[var(--border)] rounded-t-2xl md:rounded-none w-full md:w-96 max-h-[80vh] md:max-h-none md:h-full overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--border)]">
          <h3 className="font-semibold text-[var(--foreground)] truncate">
            Details
          </h3>
          <button
            onClick={onClose}
            className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--primary)]" />
          </div>
        ) : decrypted ? (
          <div className="p-4 space-y-4">
            {/* Item header */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[var(--muted)] flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 text-[var(--primary)]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-[var(--foreground)] truncate">
                  {decrypted.title}
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {item.type === "login"
                    ? "Identifiant"
                    : item.type === "note"
                    ? "Note securisee"
                    : "Carte bancaire"}
                </p>
              </div>
              <button
                onClick={() => toggleFavorite(item.id)}
                className={`p-1.5 rounded-md hover:bg-[var(--muted)] transition-colors ${
                  item.favorite ? "text-yellow-500" : "text-[var(--muted-foreground)]"
                }`}
              >
                {item.favorite ? (
                  <Star className="w-5 h-5 fill-current" />
                ) : (
                  <StarOff className="w-5 h-5" />
                )}
              </button>
            </div>

            {/* Fields by type */}
            <div className="space-y-3">
              {/* ---- Login ---- */}
              {item.type === "login" && (
                <>
                  {decrypted.payload.username && (
                    <FieldRow
                      label="Nom d'utilisateur"
                      value={decrypted.payload.username}
                      visible={true}
                      onCopy={() =>
                        handleCopy("username", decrypted.payload.username!)
                      }
                      copied={copiedField === "username"}
                    />
                  )}
                  {decrypted.payload.password && (
                    <FieldRow
                      label="Mot de passe"
                      value={decrypted.payload.password}
                      visible={visibleFields["password"] ?? false}
                      onToggleVisibility={() =>
                        toggleFieldVisibility("password")
                      }
                      onCopy={() =>
                        handleCopy("password", decrypted.payload.password!)
                      }
                      copied={copiedField === "password"}
                      masked
                    />
                  )}
                  {decrypted.payload.urls &&
                    decrypted.payload.urls.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-[var(--muted-foreground)] mb-1">
                          URL(s)
                        </p>
                        <div className="space-y-1">
                          {decrypted.payload.urls.map((url, i) => (
                            <div
                              key={i}
                              className="flex items-center gap-2"
                            >
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-[var(--primary)] hover:underline truncate flex-1"
                              >
                                {url}
                              </a>
                              <button
                                onClick={() => handleCopy(`url-${i}`, url)}
                                className="shrink-0 p-1 rounded text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                              >
                                {copiedField === `url-${i}` ? (
                                  <Check className="w-3.5 h-3.5 text-green-500" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shrink-0 p-1 rounded text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  {decrypted.payload.notes && (
                    <div>
                      <p className="text-xs font-medium text-[var(--muted-foreground)] mb-1">
                        Notes
                      </p>
                      <p className="text-sm text-[var(--foreground)] whitespace-pre-wrap bg-[var(--muted)] rounded-lg p-3">
                        {decrypted.payload.notes}
                      </p>
                    </div>
                  )}
                </>
              )}

              {/* ---- Note ---- */}
              {item.type === "note" && decrypted.payload.notes && (
                <div>
                  <p className="text-xs font-medium text-[var(--muted-foreground)] mb-1">
                    Contenu
                  </p>
                  <div className="bg-[var(--muted)] rounded-lg p-3">
                    <p className="text-sm text-[var(--foreground)] whitespace-pre-wrap">
                      {decrypted.payload.notes}
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      handleCopy("notes", decrypted.payload.notes!)
                    }
                    className="mt-2 flex items-center gap-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  >
                    {copiedField === "notes" ? (
                      <Check className="w-3.5 h-3.5 text-green-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    Copier le contenu
                  </button>
                </div>
              )}

              {/* ---- Card ---- */}
              {item.type === "card" && (
                <>
                  {decrypted.payload.cardholderName && (
                    <FieldRow
                      label="Titulaire"
                      value={decrypted.payload.cardholderName}
                      visible={true}
                      onCopy={() =>
                        handleCopy(
                          "cardholder",
                          decrypted.payload.cardholderName!
                        )
                      }
                      copied={copiedField === "cardholder"}
                    />
                  )}
                  {decrypted.payload.cardNumber && (
                    <FieldRow
                      label="Numero de carte"
                      value={decrypted.payload.cardNumber}
                      visible={visibleFields["cardNumber"] ?? false}
                      onToggleVisibility={() =>
                        toggleFieldVisibility("cardNumber")
                      }
                      onCopy={() =>
                        handleCopy(
                          "cardNumber",
                          decrypted.payload.cardNumber!
                        )
                      }
                      copied={copiedField === "cardNumber"}
                      masked
                    />
                  )}
                  {decrypted.payload.cardExpiry && (
                    <FieldRow
                      label="Expiration"
                      value={decrypted.payload.cardExpiry}
                      visible={true}
                      onCopy={() =>
                        handleCopy(
                          "cardExpiry",
                          decrypted.payload.cardExpiry!
                        )
                      }
                      copied={copiedField === "cardExpiry"}
                    />
                  )}
                  {decrypted.payload.cardCvv && (
                    <FieldRow
                      label="CVV"
                      value={decrypted.payload.cardCvv}
                      visible={visibleFields["cardCvv"] ?? false}
                      onToggleVisibility={() =>
                        toggleFieldVisibility("cardCvv")
                      }
                      onCopy={() =>
                        handleCopy("cardCvv", decrypted.payload.cardCvv!)
                      }
                      copied={copiedField === "cardCvv"}
                      masked
                    />
                  )}
                  {decrypted.payload.notes && (
                    <div>
                      <p className="text-xs font-medium text-[var(--muted-foreground)] mb-1">
                        Notes
                      </p>
                      <p className="text-sm text-[var(--foreground)] whitespace-pre-wrap bg-[var(--muted)] rounded-lg p-3">
                        {decrypted.payload.notes}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Metadata */}
            <div className="pt-3 border-t border-[var(--border)] space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  Cree le{" "}
                  {new Date(item.createdAt).toLocaleDateString("fr-FR", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  Modifie le{" "}
                  {new Date(item.updatedAt).toLocaleDateString("fr-FR", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>
            </div>

            {/* History section */}
            <div className="pt-3 border-t border-[var(--border)]">
              <p className="text-xs font-medium text-[var(--muted-foreground)] mb-2">
                Historique
              </p>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
                  <div className="w-1.5 h-1.5 rounded-full bg-[var(--primary)]" />
                  <span>
                    Derniere modification :{" "}
                    {new Date(item.updatedAt).toLocaleDateString("fr-FR")}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
                  <div className="w-1.5 h-1.5 rounded-full bg-[var(--muted-foreground)]" />
                  <span>
                    Creation :{" "}
                    {new Date(item.createdAt).toLocaleDateString("fr-FR")}
                  </span>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2 pt-3">
              <button
                onClick={() => onEdit(decrypted)}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors"
              >
                <Pencil className="w-4 h-4" />
                Modifier
              </button>
              <button
                onClick={() => onDelete(item.id)}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-red-200 dark:border-red-800 text-sm font-medium text-[var(--destructive)] hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Supprimer
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center py-12">
            <p className="text-sm text-[var(--muted-foreground)]">
              Impossible de dechiffrer cet element
            </p>
          </div>
        )}

        {/* Toast notification */}
        {toastMessage && (
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 md:absolute md:bottom-4 md:left-1/2 md:-translate-x-1/2 px-4 py-2 rounded-lg bg-[var(--foreground)] text-[var(--background)] text-sm shadow-lg z-50 animate-in fade-in slide-in-from-bottom-2">
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Reusable Field Row ──────────────────────────────────── */

interface FieldRowProps {
  label: string;
  value: string;
  visible: boolean;
  onToggleVisibility?: () => void;
  onCopy: () => void;
  copied: boolean;
  masked?: boolean;
}

function FieldRow({
  label,
  value,
  visible,
  onToggleVisibility,
  onCopy,
  copied,
  masked = false,
}: FieldRowProps) {
  const displayValue = masked && !visible ? "\u2022".repeat(Math.min(value.length, 20)) : value;

  return (
    <div>
      <p className="text-xs font-medium text-[var(--muted-foreground)] mb-1">
        {label}
      </p>
      <div className="flex items-center gap-1 bg-[var(--muted)] rounded-lg px-3 py-2">
        <span
          className={`flex-1 text-sm truncate ${
            masked && !visible
              ? "text-[var(--muted-foreground)] font-mono tracking-wider"
              : "text-[var(--foreground)] font-mono"
          }`}
        >
          {displayValue}
        </span>
        {masked && onToggleVisibility && (
          <button
            onClick={onToggleVisibility}
            className="shrink-0 p-1 rounded text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          >
            {visible ? (
              <EyeOff className="w-3.5 h-3.5" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
          </button>
        )}
        <button
          onClick={onCopy}
          className="shrink-0 p-1 rounded text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-green-500" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}
