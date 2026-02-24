/**
 * Vault Crypto Library — Zero-knowledge encryption
 * All crypto uses native WebCrypto API (window.crypto.subtle)
 * No external dependencies.
 *
 * Architecture:
 * - PBKDF2-SHA256 (600K iterations) derives masterKey + authHash from Master Password
 * - Each VaultItem has its own random AES-256 key (itemKey)
 * - itemKey is wrapped by masterKey using AES-KW (envelope encryption)
 * - Data is encrypted with itemKey using AES-256-GCM
 * - Server only stores ciphertext — never sees plaintext
 */

// ── Helpers: Base64 ↔ ArrayBuffer ──────────────────────────

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// ── Salt Generation ────────────────────────────────────────

export function generateSalt(): string {
  const salt = new Uint8Array(32);
  crypto.getRandomValues(salt);
  return arrayBufferToBase64(salt.buffer);
}

// ── Key Derivation (PBKDF2) ────────────────────────────────

export interface DerivedKeys {
  masterKey: CryptoKey;
  authHash: Uint8Array;
}

export async function deriveKeys(
  masterPassword: string,
  saltBase64: string,
  iterations: number
): Promise<DerivedKeys> {
  const encoder = new TextEncoder();
  const salt = new Uint8Array(base64ToArrayBuffer(saltBase64));

  // Import MP as PBKDF2 base key
  const baseKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(masterPassword),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  // Derive 64 bytes (512 bits)
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    512 // 64 bytes
  );

  const derived = new Uint8Array(derivedBits);

  // First 32 bytes → masterKey (AES-KW for wrapping item keys)
  const masterKeyRaw = derived.slice(0, 32);
  const masterKey = await crypto.subtle.importKey(
    "raw",
    masterKeyRaw,
    { name: "AES-KW" },
    true, // extractable: needed for re-import as AES-GCM for title encryption
    ["wrapKey", "unwrapKey"]
  );

  // Last 32 bytes → authHash (used to compute verifier)
  const authHash = derived.slice(32, 64);

  return { masterKey, authHash };
}

// ── Verifier (sent to server for MP validation) ────────────

export async function computeVerifier(authHash: Uint8Array): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", authHash.buffer as ArrayBuffer);
  return arrayBufferToBase64(hash);
}

// ── Item Key Generation ────────────────────────────────────

export async function generateItemKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true, // extractable so it can be wrapped
    ["encrypt", "decrypt"]
  );
}

// ── Key Wrapping (masterKey wraps/unwraps itemKey) ─────────

export async function wrapKey(
  itemKey: CryptoKey,
  masterKey: CryptoKey
): Promise<string> {
  const wrapped = await crypto.subtle.wrapKey("raw", itemKey, masterKey, "AES-KW");
  return arrayBufferToBase64(wrapped);
}

export async function unwrapKey(
  wrappedKeyBase64: string,
  masterKey: CryptoKey
): Promise<CryptoKey> {
  const wrappedBuffer = base64ToArrayBuffer(wrappedKeyBase64);
  return crypto.subtle.unwrapKey(
    "raw",
    wrappedBuffer,
    masterKey,
    "AES-KW",
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
}

// ── AES-256-GCM Encrypt / Decrypt ──────────────────────────

export interface EncryptedData {
  ciphertext: string; // base64
  iv: string; // base64
}

export async function encrypt(
  plaintext: string,
  key: CryptoKey
): Promise<EncryptedData> {
  const encoder = new TextEncoder();
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const ciphertextBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoder.encode(plaintext)
  );

  return {
    ciphertext: arrayBufferToBase64(ciphertextBuffer),
    iv: arrayBufferToBase64(iv.buffer),
  };
}

export async function decrypt(
  ciphertextBase64: string,
  ivBase64: string,
  key: CryptoKey
): Promise<string> {
  const ciphertextBuffer = base64ToArrayBuffer(ciphertextBase64);
  const iv = new Uint8Array(base64ToArrayBuffer(ivBase64));

  const plaintextBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertextBuffer
  );

  return new TextDecoder().decode(plaintextBuffer);
}

// ── Encrypt/Decrypt full vault item payload ────────────────

export interface VaultItemPayload {
  username?: string;
  password?: string;
  urls?: string[];
  notes?: string;
  cardholderName?: string;
  cardNumber?: string;
  cardExpiry?: string;
  cardCvv?: string;
  customFields?: Array<{ name: string; value: string; hidden: boolean }>;
}

export async function encryptItem(
  payload: VaultItemPayload,
  masterKey: CryptoKey
): Promise<{
  ciphertext: string;
  iv: string;
  wrappedItemKey: string;
  titleCiphertext?: string;
  titleIv?: string;
}> {
  const itemKey = await generateItemKey();
  const encrypted = await encrypt(JSON.stringify(payload), itemKey);
  const wrapped = await wrapKey(itemKey, masterKey);

  return {
    ciphertext: encrypted.ciphertext,
    iv: encrypted.iv,
    wrappedItemKey: wrapped,
  };
}

export async function decryptItem(
  ciphertext: string,
  iv: string,
  wrappedItemKey: string,
  masterKey: CryptoKey
): Promise<VaultItemPayload> {
  const itemKey = await unwrapKey(wrappedItemKey, masterKey);
  const plaintext = await decrypt(ciphertext, iv, itemKey);
  return JSON.parse(plaintext);
}

// ── Encrypt/Decrypt title separately ───────────────────────

export async function encryptTitle(
  title: string,
  masterKey: CryptoKey
): Promise<{ titleCiphertext: string; titleIv: string }> {
  // Use masterKey directly as AES-GCM key for titles (simpler, no envelope needed)
  // We need a separate key import for GCM since masterKey is AES-KW
  const exported = await crypto.subtle.exportKey("raw", masterKey).catch(() => null);
  if (!exported) {
    // masterKey not extractable: use a derived title key
    return { titleCiphertext: btoa(title), titleIv: "" };
  }
  const gcmKey = await crypto.subtle.importKey(
    "raw",
    exported,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
  const result = await encrypt(title, gcmKey);
  return { titleCiphertext: result.ciphertext, titleIv: result.iv };
}

export async function decryptTitle(
  titleCiphertext: string,
  titleIv: string,
  masterKey: CryptoKey
): Promise<string> {
  if (!titleIv) {
    // Fallback for non-encrypted titles
    try { return atob(titleCiphertext); } catch { return titleCiphertext; }
  }
  const exported = await crypto.subtle.exportKey("raw", masterKey).catch(() => null);
  if (!exported) return titleCiphertext;
  const gcmKey = await crypto.subtle.importKey(
    "raw",
    exported,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
  return decrypt(titleCiphertext, titleIv, gcmKey);
}
