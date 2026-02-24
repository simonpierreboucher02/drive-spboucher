import { create } from "zustand";
import {
  deriveKeys,
  computeVerifier,
  encryptItem,
  decryptItem,
  encrypt,
  decrypt,
  encryptTitle,
  decryptTitle,
  generateSalt,
  generateItemKey,
  wrapKey,
  unwrapKey,
  type VaultItemPayload,
} from "@/lib/vault/crypto";

export interface VaultItemMeta {
  id: string;
  type: string;
  folderId: string | null;
  titleCiphertext: string;
  titleIv: string;
  wrappedItemKey: string;
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  // Client-side decrypted
  _title?: string;
}

export interface VaultFolderMeta {
  id: string;
  nameCiphertext: string;
  nameIv: string;
  wrappedKey: string;
  parentId: string | null;
  sortOrder: number;
  // Client-side decrypted
  _name?: string;
}

export interface DecryptedVaultItem {
  id?: string;
  type: string;
  folderId: string | null;
  title: string;
  favorite: boolean;
  payload: VaultItemPayload;
}

interface VaultState {
  isSetup: boolean;
  isUnlocked: boolean;
  masterKey: CryptoKey | null;
  items: VaultItemMeta[];
  folders: VaultFolderMeta[];
  lockTimeoutMinutes: number;
  loading: boolean;

  checkSetup: () => Promise<void>;
  setup: (masterPassword: string) => Promise<void>;
  unlock: (masterPassword: string) => Promise<boolean>;
  lock: () => void;
  fetchItems: () => Promise<void>;
  fetchFolders: () => Promise<void>;
  decryptTitles: () => Promise<void>;
  decryptFolderNames: () => Promise<void>;
  createItem: (item: DecryptedVaultItem) => Promise<string>;
  updateItem: (id: string, item: DecryptedVaultItem) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  restoreItem: (id: string) => Promise<void>;
  permanentDeleteItem: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  getDecryptedItem: (id: string) => Promise<DecryptedVaultItem | null>;
  createFolder: (name: string) => Promise<string>;
  updateFolder: (id: string, name: string) => Promise<void>;
  deleteFolder: (id: string) => Promise<void>;
  setLockTimeout: (minutes: number) => void;
}

export const useVault = create<VaultState>((set, get) => ({
  isSetup: false,
  isUnlocked: false,
  masterKey: null,
  items: [],
  folders: [],
  lockTimeoutMinutes: 5,
  loading: false,

  checkSetup: async () => {
    const res = await fetch("/api/vault/config");
    const data = await res.json();
    set({ isSetup: data.hasVault });
  },

  setup: async (masterPassword: string) => {
    const salt = generateSalt();
    const iterations = 600000;
    const { masterKey, authHash } = await deriveKeys(masterPassword, salt, iterations);
    const verifier = await computeVerifier(authHash);

    const res = await fetch("/api/vault/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ salt, iterations, verifier }),
    });

    if (!res.ok) throw new Error("Setup failed");

    set({ isSetup: true, isUnlocked: true, masterKey });
  },

  unlock: async (masterPassword: string) => {
    const configRes = await fetch("/api/vault/config");
    const config = await configRes.json();
    if (!config.hasVault) return false;

    const { masterKey, authHash } = await deriveKeys(
      masterPassword,
      config.salt,
      config.iterations
    );
    const verifier = await computeVerifier(authHash);

    const verifyRes = await fetch("/api/vault/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verifier }),
    });

    const result = await verifyRes.json();
    if (!result.ok) return false;

    set({ isUnlocked: true, masterKey });

    // Load data after unlock
    await get().fetchItems();
    await get().fetchFolders();

    return true;
  },

  lock: () => {
    set({
      isUnlocked: false,
      masterKey: null,
      items: [],
      folders: [],
    });
  },

  fetchItems: async () => {
    set({ loading: true });
    const res = await fetch("/api/vault/items");
    const items = await res.json();
    set({ items, loading: false });
    await get().decryptTitles();
  },

  fetchFolders: async () => {
    const res = await fetch("/api/vault/folders");
    const folders = await res.json();
    set({ folders });
    await get().decryptFolderNames();
  },

  decryptTitles: async () => {
    const { masterKey, items } = get();
    if (!masterKey) return;

    const decrypted = await Promise.all(
      items.map(async (item) => {
        try {
          const title = await decryptTitle(item.titleCiphertext, item.titleIv, masterKey);
          return { ...item, _title: title };
        } catch {
          return { ...item, _title: "[Erreur de déchiffrement]" };
        }
      })
    );
    set({ items: decrypted });
  },

  decryptFolderNames: async () => {
    const { masterKey, folders } = get();
    if (!masterKey) return;

    const decrypted = await Promise.all(
      folders.map(async (folder) => {
        try {
          const name = await decryptTitle(folder.nameCiphertext, folder.nameIv, masterKey);
          return { ...folder, _name: name };
        } catch {
          return { ...folder, _name: "[Erreur]" };
        }
      })
    );
    set({ folders: decrypted });
  },

  createItem: async (item: DecryptedVaultItem) => {
    const { masterKey } = get();
    if (!masterKey) throw new Error("Vault locked");

    const { titleCiphertext, titleIv } = await encryptTitle(item.title, masterKey);
    const encrypted = await encryptItem(item.payload, masterKey);

    const res = await fetch("/api/vault/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: item.type,
        folderId: item.folderId,
        titleCiphertext,
        titleIv,
        ciphertext: encrypted.ciphertext,
        iv: encrypted.iv,
        wrappedItemKey: encrypted.wrappedItemKey,
        favorite: item.favorite,
      }),
    });

    const result = await res.json();
    await get().fetchItems();
    return result.id;
  },

  updateItem: async (id: string, item: DecryptedVaultItem) => {
    const { masterKey } = get();
    if (!masterKey) throw new Error("Vault locked");

    const { titleCiphertext, titleIv } = await encryptTitle(item.title, masterKey);
    const encrypted = await encryptItem(item.payload, masterKey);

    await fetch(`/api/vault/items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: item.type,
        folderId: item.folderId,
        titleCiphertext,
        titleIv,
        ciphertext: encrypted.ciphertext,
        iv: encrypted.iv,
        wrappedItemKey: encrypted.wrappedItemKey,
        favorite: item.favorite,
      }),
    });

    await get().fetchItems();
  },

  deleteItem: async (id: string) => {
    await fetch(`/api/vault/items/${id}`, { method: "DELETE" });
    set({ items: get().items.filter((i) => i.id !== id) });
  },

  restoreItem: async (id: string) => {
    await fetch(`/api/vault/items/${id}/restore`, { method: "POST" });
    await get().fetchItems();
  },

  permanentDeleteItem: async (id: string) => {
    await fetch(`/api/vault/items/${id}/permanent`, { method: "DELETE" });
    set({ items: get().items.filter((i) => i.id !== id) });
  },

  toggleFavorite: async (id: string) => {
    const item = get().items.find((i) => i.id === id);
    if (!item) return;
    await fetch(`/api/vault/items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ favorite: !item.favorite }),
    });
    set({
      items: get().items.map((i) =>
        i.id === id ? { ...i, favorite: !i.favorite } : i
      ),
    });
  },

  getDecryptedItem: async (id: string) => {
    const { masterKey } = get();
    if (!masterKey) return null;

    const res = await fetch(`/api/vault/items/${id}`);
    if (!res.ok) return null;
    const item = await res.json();

    const title = await decryptTitle(item.titleCiphertext, item.titleIv, masterKey);
    const payload = await decryptItem(
      item.ciphertext,
      item.iv,
      item.wrappedItemKey,
      masterKey
    );

    return {
      id: item.id,
      type: item.type,
      folderId: item.folderId,
      title,
      favorite: item.favorite,
      payload,
    };
  },

  createFolder: async (name: string) => {
    const { masterKey } = get();
    if (!masterKey) throw new Error("Vault locked");

    const { titleCiphertext, titleIv } = await encryptTitle(name, masterKey);
    const itemKey = await generateItemKey();
    const wrappedKey = await wrapKey(itemKey, masterKey);

    const res = await fetch("/api/vault/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nameCiphertext: titleCiphertext,
        nameIv: titleIv,
        wrappedKey,
      }),
    });

    const result = await res.json();
    await get().fetchFolders();
    return result.id;
  },

  updateFolder: async (id: string, name: string) => {
    const { masterKey } = get();
    if (!masterKey) throw new Error("Vault locked");

    const { titleCiphertext, titleIv } = await encryptTitle(name, masterKey);

    await fetch(`/api/vault/folders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nameCiphertext: titleCiphertext, nameIv: titleIv }),
    });

    await get().fetchFolders();
  },

  deleteFolder: async (id: string) => {
    await fetch(`/api/vault/folders/${id}`, { method: "DELETE" });
    await get().fetchFolders();
    await get().fetchItems(); // items may have moved to root
  },

  setLockTimeout: (minutes: number) => {
    set({ lockTimeoutMinutes: minutes });
  },
}));
