"use client";

import { analyzePasswordStrength } from "@/lib/vault/generator";

interface PasswordStrengthProps {
  password: string;
}

export function PasswordStrength({ password }: PasswordStrengthProps) {
  const strength = analyzePasswordStrength(password);

  return (
    <div className="space-y-1">
      <div className="flex gap-1">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-1.5 flex-1 rounded-full transition-colors"
            style={{
              backgroundColor:
                i <= strength.level ? strength.color : "var(--muted)",
            }}
          />
        ))}
      </div>
      <div className="flex justify-between text-xs">
        <span style={{ color: strength.color }}>{strength.label}</span>
        {password && (
          <span className="text-[var(--muted-foreground)]">
            {strength.entropy} bits
          </span>
        )}
      </div>
    </div>
  );
}
