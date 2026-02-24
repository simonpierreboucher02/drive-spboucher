"use client";

import { useState, useEffect } from "react";
import {
  X,
  Eye,
  EyeOff,
  Wand2,
  KeyRound,
  FileText,
  CreditCard,
  Star,
  StarOff,
  Plus,
  Trash2,
  Loader2,
} from "lucide-react";
import { useVault, type DecryptedVaultItem } from "@/lib/store/vault";
import { VaultFolderPicker } from "./vault-folder-picker";
import { PasswordGenerator } from "./password-generator";
import type { VaultItemPayload } from "@/lib/vault/crypto";

type ItemType = "login" | "note" | "card";

interface VaultItemFormProps {
  editItem?: DecryptedVaultItem | null;
  onClose: () => void;
  onSaved: () => void;
}

const TYPE_OPTIONS: {
  key: ItemType;
  icon: typeof KeyRound;
  label: string;
}[] = [
  { key: "login", icon: KeyRound, label: "Identifiant" },
  { key: "note", icon: FileText, label: "Note sécurisée" },
  { key: "card", icon: CreditCard, label: "Carte bancaire" },
];

export function VaultItemForm({
  editItem,
  onClose,
  onSaved,
}: VaultItemFormProps) {
  const createItem = useVault((s) => s.createItem);
  const updateItem = useVault((s) => s.updateItem);

  const [type, setType] = useState<ItemType>(
    (editItem?.type as ItemType) || "login"
  );
  const [title, setTitle] = useState(editItem?.title || "");
  const [folderId, setFolderId] = useState<string | null>(
    editItem?.folderId || null
  );
  const [favorite, setFavorite] = useState(editItem?.favorite || false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Login fields
  const [username, setUsername] = useState(editItem?.payload?.username || "");
  const [password, setPassword] = useState(editItem?.payload?.password || "");
  const [showPassword, setShowPassword] = useState(false);
  const [showGenerator, setShowGenerator] = useState(false);
  const [urls, setUrls] = useState<string[]>(
    editItem?.payload?.urls?.length ? editItem.payload.urls : [""]
  );
  const [loginNotes, setLoginNotes] = useState(editItem?.payload?.notes || "");

  // Note fields
  const [noteContent, setNoteContent] = useState(
    editItem?.payload?.notes || ""
  );

  // Card fields
  const [cardholderName, setCardholderName] = useState(
    editItem?.payload?.cardholderName || ""
  );
  const [cardNumber, setCardNumber] = useState(
    editItem?.payload?.cardNumber || ""
  );
  const [cardExpiry, setCardExpiry] = useState(
    editItem?.payload?.cardExpiry || ""
  );
  const [cardCvv, setCardCvv] = useState(editItem?.payload?.cardCvv || "");
  const [showCvv, setShowCvv] = useState(false);
  const [showCardNumber, setShowCardNumber] = useState(false);
  const [cardNotes, setCardNotes] = useState(editItem?.payload?.notes || "");

  const isEditing = !!editItem?.id;

  function buildPayload(): VaultItemPayload {
    switch (type) {
      case "login":
        return {
          username,
          password,
          urls: urls.filter((u) => u.trim()),
          notes: loginNotes,
        };
      case "note":
        return { notes: noteContent };
      case "card":
        return {
          cardholderName,
          cardNumber,
          cardExpiry,
          cardCvv,
          notes: cardNotes,
        };
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Le titre est requis.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const item: DecryptedVaultItem = {
        type,
        folderId,
        title: title.trim(),
        favorite,
        payload: buildPayload(),
      };

      if (isEditing && editItem?.id) {
        await updateItem(editItem.id, item);
      } else {
        await createItem(item);
      }
      onSaved();
    } catch {
      setError("Erreur lors de la sauvegarde.");
    } finally {
      setSaving(false);
    }
  }

  function addUrl() {
    setUrls([...urls, ""]);
  }

  function removeUrl(index: number) {
    setUrls(urls.filter((_, i) => i !== index));
  }

  function updateUrl(index: number, value: string) {
    const updated = [...urls];
    updated[index] = value;
    setUrls(updated);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full md:max-w-lg bg-[var(--card)] border border-[var(--border)] rounded-t-2xl md:rounded-lg shadow-xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--border)] shrink-0">
          <h2 className="text-lg font-semibold text-[var(--foreground)]">
            {isEditing ? "Modifier" : "Nouvel élément"}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable form body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-4 space-y-4"
        >
          {error && (
            <div className="text-sm rounded-lg p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          {/* Type selector */}
          {!isEditing && (
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                Type
              </label>
              <div className="flex gap-2">
                {TYPE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setType(opt.key)}
                      className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                        type === opt.key
                          ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]"
                          : "border-[var(--border)] text-[var(--muted-foreground)] hover:bg-[var(--muted)]"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="hidden sm:inline">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
              Titre
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nom de l'élément"
                className="flex-1 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                required
                autoFocus
              />
              <button
                type="button"
                onClick={() => setFavorite(!favorite)}
                className={`p-2 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] transition-colors ${
                  favorite ? "text-yellow-500" : "text-[var(--muted-foreground)]"
                }`}
                title={favorite ? "Retirer des favoris" : "Ajouter aux favoris"}
              >
                {favorite ? (
                  <Star className="w-4 h-4 fill-current" />
                ) : (
                  <StarOff className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Folder picker */}
          <VaultFolderPicker value={folderId} onChange={setFolderId} />

          {/* ---- Login fields ---- */}
          {type === "login" && (
            <>
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  Nom d&apos;utilisateur
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="utilisateur@exemple.com"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                  autoComplete="off"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  Mot de passe
                </label>
                <div className="relative flex items-center gap-1">
                  <div className="relative flex-1">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mot de passe"
                      className="w-full px-3 py-2 pr-10 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      autoComplete="new-password"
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
                    type="button"
                    onClick={() => setShowGenerator(!showGenerator)}
                    className={`p-2 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] transition-colors ${
                      showGenerator
                        ? "bg-[var(--primary)]/10 text-[var(--primary)]"
                        : "text-[var(--muted-foreground)]"
                    }`}
                    title="Générateur de mot de passe"
                  >
                    <Wand2 className="w-4 h-4" />
                  </button>
                </div>
                {showGenerator && (
                  <div className="mt-2">
                    <PasswordGenerator
                      compact
                      onUse={(val) => {
                        setPassword(val);
                        setShowGenerator(false);
                      }}
                    />
                  </div>
                )}
              </div>

              {/* URLs */}
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  URL(s)
                </label>
                <div className="space-y-2">
                  {urls.map((url, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        type="url"
                        value={url}
                        onChange={(e) => updateUrl(i, e.target.value)}
                        placeholder="https://exemple.com"
                        className="flex-1 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      />
                      {urls.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeUrl(i)}
                          className="p-2 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--destructive)] hover:bg-[var(--muted)] transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addUrl}
                    className="flex items-center gap-1 text-xs text-[var(--primary)] hover:underline"
                  >
                    <Plus className="w-3 h-3" />
                    Ajouter une URL
                  </button>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  Notes
                </label>
                <textarea
                  value={loginNotes}
                  onChange={(e) => setLoginNotes(e.target.value)}
                  placeholder="Notes optionnelles..."
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                />
              </div>
            </>
          )}

          {/* ---- Note fields ---- */}
          {type === "note" && (
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                Contenu
              </label>
              <textarea
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Votre note sécurisée..."
                rows={8}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
              />
            </div>
          )}

          {/* ---- Card fields ---- */}
          {type === "card" && (
            <>
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  Titulaire de la carte
                </label>
                <input
                  type="text"
                  value={cardholderName}
                  onChange={(e) => setCardholderName(e.target.value)}
                  placeholder="NOM PRENOM"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                  autoComplete="off"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  Numéro de carte
                </label>
                <div className="relative">
                  <input
                    type={showCardNumber ? "text" : "password"}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="1234 5678 9012 3456"
                    className="w-full px-3 py-2 pr-10 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCardNumber(!showCardNumber)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  >
                    {showCardNumber ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                    Expiration
                  </label>
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    placeholder="MM/AA"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                    autoComplete="off"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                    CVV
                  </label>
                  <div className="relative">
                    <input
                      type={showCvv ? "text" : "password"}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      placeholder="123"
                      className="w-full px-3 py-2 pr-10 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCvv(!showCvv)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                    >
                      {showCvv ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  Notes
                </label>
                <textarea
                  value={cardNotes}
                  onChange={(e) => setCardNotes(e.target.value)}
                  placeholder="Notes optionnelles..."
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                />
              </div>
            </>
          )}
        </form>

        {/* Footer buttons */}
        <div className="flex gap-3 p-4 border-t border-[var(--border)] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors"
          >
            Annuler
          </button>
          <button
            type="submit"
            form="vault-item-form"
            disabled={saving}
            onClick={handleSubmit}
            className="flex-1 py-2.5 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Enregistrement...
              </>
            ) : isEditing ? (
              "Modifier"
            ) : (
              "Créer"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
