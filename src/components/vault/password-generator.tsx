"use client";

import { useState, useCallback, useEffect } from "react";
import { RefreshCw, Copy, Check } from "lucide-react";
import {
  generatePassword,
  generatePassphrase,
  calculateEntropy,
  calculatePassphraseEntropy,
  getStrength,
  PROFILES,
  type PasswordOptions,
  type PassphraseOptions,
} from "@/lib/vault/generator";
import { secureCopy } from "@/lib/vault/clipboard";
import { PasswordStrength } from "./password-strength";

type TabType = "password" | "passphrase";

interface PasswordGeneratorProps {
  onUse?: (value: string) => void;
  compact?: boolean;
}

const SEPARATORS = [
  { label: "Tiret (-)", value: "-" },
  { label: "Espace ( )", value: " " },
  { label: "Point (.)", value: "." },
  { label: "Underscore (_)", value: "_" },
  { label: "Aucun", value: "" },
];

export function PasswordGenerator({ onUse, compact = false }: PasswordGeneratorProps) {
  const [tab, setTab] = useState<TabType>("password");
  const [generated, setGenerated] = useState("");
  const [copied, setCopied] = useState(false);

  // Password options
  const [pwOptions, setPwOptions] = useState<PasswordOptions>({
    ...PROFILES.strong,
  });

  // Passphrase options
  const [ppOptions, setPpOptions] = useState<PassphraseOptions>({
    wordCount: 4,
    separator: "-",
    capitalize: true,
    addNumber: true,
  });

  const regenerate = useCallback(() => {
    if (tab === "password") {
      setGenerated(generatePassword(pwOptions));
    } else {
      setGenerated(generatePassphrase(ppOptions));
    }
    setCopied(false);
  }, [tab, pwOptions, ppOptions]);

  // Regenerate when options or tab change
  useEffect(() => {
    regenerate();
  }, [regenerate]);

  async function handleCopy() {
    const ok = await secureCopy(generated);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  function handleProfileChange(profileName: string) {
    const profile = PROFILES[profileName];
    if (profile) {
      setPwOptions({ ...profile });
    }
  }

  const entropy =
    tab === "password"
      ? calculateEntropy(pwOptions)
      : calculatePassphraseEntropy(ppOptions);
  const strength = getStrength(entropy);

  return (
    <div
      className={`bg-[var(--card)] border border-[var(--border)] rounded-lg ${
        compact ? "p-3" : "p-5"
      }`}
    >
      {/* Tab selector */}
      <div className="flex rounded-lg bg-[var(--muted)] p-1 mb-4">
        <button
          type="button"
          onClick={() => setTab("password")}
          className={`flex-1 text-sm py-1.5 rounded-md font-medium transition-colors ${
            tab === "password"
              ? "bg-[var(--card)] text-[var(--foreground)] shadow-sm"
              : "text-[var(--muted-foreground)]"
          }`}
        >
          Mot de passe
        </button>
        <button
          type="button"
          onClick={() => setTab("passphrase")}
          className={`flex-1 text-sm py-1.5 rounded-md font-medium transition-colors ${
            tab === "passphrase"
              ? "bg-[var(--card)] text-[var(--foreground)] shadow-sm"
              : "text-[var(--muted-foreground)]"
          }`}
        >
          Phrase de passe
        </button>
      </div>

      {/* Generated output */}
      <div className="flex items-center gap-2 mb-4 p-3 rounded-lg bg-[var(--background)] border border-[var(--border)]">
        <code className="flex-1 text-sm text-[var(--foreground)] break-all font-mono min-h-[1.5rem]">
          {generated}
        </code>
        <button
          type="button"
          onClick={handleCopy}
          className="shrink-0 p-1.5 rounded-md hover:bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          title="Copier"
        >
          {copied ? (
            <Check className="w-4 h-4 text-green-500" />
          ) : (
            <Copy className="w-4 h-4" />
          )}
        </button>
        <button
          type="button"
          onClick={regenerate}
          className="shrink-0 p-1.5 rounded-md hover:bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          title="Régénérer"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Strength bar */}
      <div className="mb-4">
        <PasswordStrength password={generated} />
        <div className="flex justify-between text-xs mt-1">
          <span className="text-[var(--muted-foreground)]">
            Entropie: {entropy} bits
          </span>
          <span style={{ color: strength.color }}>{strength.label}</span>
        </div>
      </div>

      {/* Password options */}
      {tab === "password" && (
        <div className="space-y-3">
          {/* Profiles */}
          <div>
            <label className="text-xs font-medium text-[var(--muted-foreground)] mb-1 block">
              Profils
            </label>
            <div className="flex gap-2 flex-wrap">
              {Object.keys(PROFILES).map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => handleProfileChange(name)}
                  className="px-2.5 py-1 text-xs rounded-md border border-[var(--border)] hover:bg-[var(--muted)] text-[var(--foreground)] capitalize transition-colors"
                >
                  {name === "strong"
                    ? "Fort"
                    : name === "maximum"
                    ? "Maximum"
                    : "PIN"}
                </button>
              ))}
            </div>
          </div>

          {/* Length slider */}
          <div>
            <div className="flex justify-between text-xs mb-1">
              <label className="font-medium text-[var(--muted-foreground)]">
                Longueur
              </label>
              <span className="text-[var(--foreground)] font-mono">
                {pwOptions.length}
              </span>
            </div>
            <input
              type="range"
              min={8}
              max={128}
              value={pwOptions.length}
              onChange={(e) =>
                setPwOptions((o) => ({
                  ...o,
                  length: parseInt(e.target.value),
                }))
              }
              className="w-full accent-[var(--primary)]"
            />
            <div className="flex justify-between text-[10px] text-[var(--muted-foreground)]">
              <span>8</span>
              <span>128</span>
            </div>
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { key: "uppercase" as const, label: "Majuscules (A-Z)" },
              { key: "lowercase" as const, label: "Minuscules (a-z)" },
              { key: "digits" as const, label: "Chiffres (0-9)" },
              { key: "symbols" as const, label: "Symboles (!@#...)" },
            ].map(({ key, label }) => (
              <label
                key={key}
                className="flex items-center gap-2 text-sm text-[var(--foreground)] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={pwOptions[key]}
                  onChange={(e) =>
                    setPwOptions((o) => ({ ...o, [key]: e.target.checked }))
                  }
                  className="rounded border-[var(--border)] accent-[var(--primary)]"
                />
                {label}
              </label>
            ))}
          </div>

          {/* Advanced toggles */}
          <div className="space-y-2 pt-1 border-t border-[var(--border)]">
            <label className="flex items-center gap-2 text-sm text-[var(--foreground)] cursor-pointer">
              <input
                type="checkbox"
                checked={pwOptions.excludeAmbiguous}
                onChange={(e) =>
                  setPwOptions((o) => ({
                    ...o,
                    excludeAmbiguous: e.target.checked,
                  }))
                }
                className="rounded border-[var(--border)] accent-[var(--primary)]"
              />
              Exclure les caractères ambigus (0, O, l, 1)
            </label>
            <label className="flex items-center gap-2 text-sm text-[var(--foreground)] cursor-pointer">
              <input
                type="checkbox"
                checked={pwOptions.requireEachSet}
                onChange={(e) =>
                  setPwOptions((o) => ({
                    ...o,
                    requireEachSet: e.target.checked,
                  }))
                }
                className="rounded border-[var(--border)] accent-[var(--primary)]"
              />
              Exiger au moins un de chaque type
            </label>
          </div>
        </div>
      )}

      {/* Passphrase options */}
      {tab === "passphrase" && (
        <div className="space-y-3">
          {/* Word count slider */}
          <div>
            <div className="flex justify-between text-xs mb-1">
              <label className="font-medium text-[var(--muted-foreground)]">
                Nombre de mots
              </label>
              <span className="text-[var(--foreground)] font-mono">
                {ppOptions.wordCount}
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={8}
              value={ppOptions.wordCount}
              onChange={(e) =>
                setPpOptions((o) => ({
                  ...o,
                  wordCount: parseInt(e.target.value),
                }))
              }
              className="w-full accent-[var(--primary)]"
            />
            <div className="flex justify-between text-[10px] text-[var(--muted-foreground)]">
              <span>3</span>
              <span>8</span>
            </div>
          </div>

          {/* Separator select */}
          <div>
            <label className="text-xs font-medium text-[var(--muted-foreground)] mb-1 block">
              Séparateur
            </label>
            <select
              value={ppOptions.separator}
              onChange={(e) =>
                setPpOptions((o) => ({ ...o, separator: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
            >
              {SEPARATORS.map((sep) => (
                <option key={sep.value} value={sep.value}>
                  {sep.label}
                </option>
              ))}
            </select>
          </div>

          {/* Toggles */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm text-[var(--foreground)] cursor-pointer">
              <input
                type="checkbox"
                checked={ppOptions.capitalize}
                onChange={(e) =>
                  setPpOptions((o) => ({
                    ...o,
                    capitalize: e.target.checked,
                  }))
                }
                className="rounded border-[var(--border)] accent-[var(--primary)]"
              />
              Majuscule initiale
            </label>
            <label className="flex items-center gap-2 text-sm text-[var(--foreground)] cursor-pointer">
              <input
                type="checkbox"
                checked={ppOptions.addNumber}
                onChange={(e) =>
                  setPpOptions((o) => ({
                    ...o,
                    addNumber: e.target.checked,
                  }))
                }
                className="rounded border-[var(--border)] accent-[var(--primary)]"
              />
              Ajouter un nombre
            </label>
          </div>
        </div>
      )}

      {/* Use button */}
      {onUse && (
        <button
          type="button"
          onClick={() => onUse(generated)}
          className="w-full mt-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Utiliser
        </button>
      )}
    </div>
  );
}
