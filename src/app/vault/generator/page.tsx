"use client";

import { KeyRound } from "lucide-react";
import { PasswordGenerator } from "@/components/vault/password-generator";

export default function GeneratorPage() {
  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h1 className="text-xl font-bold text-[var(--foreground)] flex items-center gap-2 mb-6">
        <KeyRound className="w-6 h-6" />
        Générateur de mot de passe
      </h1>
      <PasswordGenerator />
    </div>
  );
}
