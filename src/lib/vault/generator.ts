/**
 * Password Generator — cryptographically secure
 * Uses crypto.getRandomValues() for all randomness.
 */

const LOWERCASE = "abcdefghijklmnopqrstuvwxyz";
const UPPERCASE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";
const SYMBOLS = "!@#$%^&*()_+-=[]{}|;:,.<>?";
const AMBIGUOUS = "O0Il1|";

export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  digits: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
  requireEachSet: boolean;
}

export interface PassphraseOptions {
  wordCount: number;
  separator: string;
  capitalize: boolean;
  addNumber: boolean;
}

export const PROFILES: Record<string, PasswordOptions> = {
  strong: {
    length: 20,
    uppercase: true,
    lowercase: true,
    digits: true,
    symbols: true,
    excludeAmbiguous: false,
    requireEachSet: true,
  },
  maximum: {
    length: 40,
    uppercase: true,
    lowercase: true,
    digits: true,
    symbols: true,
    excludeAmbiguous: false,
    requireEachSet: true,
  },
  pin: {
    length: 6,
    uppercase: false,
    lowercase: false,
    digits: true,
    symbols: false,
    excludeAmbiguous: false,
    requireEachSet: false,
  },
};

function getSecureRandom(max: number): number {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return array[0] % max;
}

function buildCharPool(options: PasswordOptions): string {
  let pool = "";
  if (options.lowercase) pool += LOWERCASE;
  if (options.uppercase) pool += UPPERCASE;
  if (options.digits) pool += DIGITS;
  if (options.symbols) pool += SYMBOLS;

  if (options.excludeAmbiguous) {
    pool = pool
      .split("")
      .filter((c) => !AMBIGUOUS.includes(c))
      .join("");
  }

  return pool;
}

export function generatePassword(options: PasswordOptions): string {
  const pool = buildCharPool(options);
  if (pool.length === 0) return "";

  let password: string;
  let attempts = 0;

  do {
    const chars: string[] = [];
    for (let i = 0; i < options.length; i++) {
      chars.push(pool[getSecureRandom(pool.length)]);
    }
    password = chars.join("");
    attempts++;

    // Check requireEachSet constraint
    if (!options.requireEachSet || attempts > 100) break;
  } while (!meetsRequirements(password, options));

  // If after 100 attempts we still don't meet requirements, force it
  if (options.requireEachSet && !meetsRequirements(password, options)) {
    password = forceRequirements(password, options);
  }

  return password;
}

function meetsRequirements(password: string, options: PasswordOptions): boolean {
  const chars = password.split("");
  const lc = options.excludeAmbiguous
    ? LOWERCASE.replace(/[l]/g, "")
    : LOWERCASE;
  const uc = options.excludeAmbiguous
    ? UPPERCASE.replace(/[OI]/g, "")
    : UPPERCASE;
  const dg = options.excludeAmbiguous
    ? DIGITS.replace(/[01]/g, "")
    : DIGITS;

  if (options.lowercase && !chars.some((c) => lc.includes(c))) return false;
  if (options.uppercase && !chars.some((c) => uc.includes(c))) return false;
  if (options.digits && !chars.some((c) => dg.includes(c))) return false;
  if (options.symbols && !chars.some((c) => SYMBOLS.includes(c))) return false;
  return true;
}

function forceRequirements(
  password: string,
  options: PasswordOptions
): string {
  const chars = password.split("");
  const sets: string[] = [];

  if (options.lowercase) sets.push(LOWERCASE);
  if (options.uppercase) sets.push(UPPERCASE);
  if (options.digits) sets.push(DIGITS);
  if (options.symbols) sets.push(SYMBOLS);

  for (let i = 0; i < sets.length && i < chars.length; i++) {
    let pool = sets[i];
    if (options.excludeAmbiguous) {
      pool = pool
        .split("")
        .filter((c) => !AMBIGUOUS.includes(c))
        .join("");
    }
    if (!chars.some((c) => pool.includes(c))) {
      const pos = getSecureRandom(chars.length);
      chars[pos] = pool[getSecureRandom(pool.length)];
    }
  }

  return chars.join("");
}

// ── Passphrase Generator ───────────────────────────────────

export function generatePassphrase(options: PassphraseOptions): string {
  // Dynamic import wordlist to avoid bundling in every page
  const wordlist = getWordlist();
  const words: string[] = [];

  for (let i = 0; i < options.wordCount; i++) {
    let word = wordlist[getSecureRandom(wordlist.length)];
    if (options.capitalize) {
      word = word.charAt(0).toUpperCase() + word.slice(1);
    }
    words.push(word);
  }

  let result = words.join(options.separator);

  if (options.addNumber) {
    result += options.separator + (getSecureRandom(90) + 10).toString();
  }

  return result;
}

// Lazy-loaded wordlist reference
let _wordlist: string[] | null = null;

function getWordlist(): string[] {
  if (_wordlist) return _wordlist;
  // Import synchronously from wordlist module
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  _wordlist = require("./wordlist").WORDLIST;
  return _wordlist!;
}

// ── Entropy Calculation ────────────────────────────────────

export function calculateEntropy(options: PasswordOptions): number {
  const pool = buildCharPool(options);
  if (pool.length === 0) return 0;
  return Math.floor(options.length * Math.log2(pool.length));
}

export function calculatePassphraseEntropy(options: PassphraseOptions): number {
  const wordlistSize = 7776;
  let bits = options.wordCount * Math.log2(wordlistSize);
  if (options.addNumber) bits += Math.log2(90); // 10-99
  if (options.capitalize) bits += options.wordCount; // 1 bit per word for case
  return Math.floor(bits);
}

export interface StrengthResult {
  label: string;
  color: string;
  level: number; // 0-4
  entropy: number;
}

export function getStrength(entropy: number): StrengthResult {
  if (entropy < 40)
    return { label: "Très faible", color: "#ef4444", level: 0, entropy };
  if (entropy < 60)
    return { label: "Faible", color: "#f97316", level: 1, entropy };
  if (entropy < 80)
    return { label: "Correct", color: "#eab308", level: 2, entropy };
  if (entropy < 100)
    return { label: "Fort", color: "#22c55e", level: 3, entropy };
  return { label: "Très fort", color: "#3b82f6", level: 4, entropy };
}

// ── Password strength from actual password string ──────────

export function analyzePasswordStrength(password: string): StrengthResult {
  if (!password) return { label: "Très faible", color: "#ef4444", level: 0, entropy: 0 };

  let poolSize = 0;
  if (/[a-z]/.test(password)) poolSize += 26;
  if (/[A-Z]/.test(password)) poolSize += 26;
  if (/[0-9]/.test(password)) poolSize += 10;
  if (/[^a-zA-Z0-9]/.test(password)) poolSize += 32;

  const entropy = Math.floor(password.length * Math.log2(Math.max(poolSize, 1)));
  return getStrength(entropy);
}
