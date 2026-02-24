"use client";

import { useState, useEffect } from "react";
import { Shield, Lock, Plus } from "lucide-react";
import { useVault, type VaultItemMeta } from "@/lib/store/vault";
import type { DecryptedVaultItem } from "@/lib/store/vault";
import { useAutoLock } from "@/lib/vault/use-auto-lock";
import { VaultLockScreen } from "@/components/vault/vault-lock-screen";
import { VaultSetup } from "@/components/vault/vault-setup";
import { VaultItemList } from "@/components/vault/vault-item-list";
import { VaultItemForm } from "@/components/vault/vault-item-form";
import { VaultItemDetail } from "@/components/vault/vault-item-detail";

export default function VaultPage() {
  const { isSetup, isUnlocked, checkSetup, lock, items, folders } = useVault();
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<VaultItemMeta | null>(null);
  const [editingItem, setEditingItem] = useState<{ item?: DecryptedVaultItem; id?: string } | null>(null);
  const [showForm, setShowForm] = useState(false);

  useAutoLock();

  useEffect(() => {
    checkSetup().then(() => setLoading(false));
  }, [checkSetup]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-6 h-6 border-2 border-[var(--primary)] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isSetup) {
    return <VaultSetup onComplete={() => checkSetup()} />;
  }

  if (!isUnlocked) {
    return <VaultLockScreen onUnlock={() => {}} />;
  }

  // Unlocked state — main vault
  return (
    <div className="flex h-full">
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="border-b border-[var(--border)] p-4">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-xl font-bold text-[var(--foreground)] flex items-center gap-2">
              <Shield className="w-6 h-6 text-[var(--primary)]" />
              Coffre-fort
            </h1>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { setShowForm(true); setEditingItem(null); }}
                className="p-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90"
                title="Ajouter"
              >
                <Plus className="w-5 h-5" />
              </button>
              <button
                onClick={lock}
                className="p-2 rounded-lg border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]"
                title="Verrouiller"
              >
                <Lock className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Item list */}
        <div className="flex-1 overflow-auto">
          <VaultItemList
            onSelectItem={setSelectedItem}
            onCreateItem={() => { setShowForm(true); setEditingItem(null); }}
          />
        </div>
      </div>

      {/* Detail panel */}
      {selectedItem && (
        <VaultItemDetail
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onEdit={async () => {
            const store = useVault.getState();
            const decrypted = await store.getDecryptedItem(selectedItem.id);
            if (decrypted) {
              setEditingItem({ item: decrypted, id: selectedItem.id });
              setShowForm(true);
              setSelectedItem(null);
            }
          }}
          onDelete={async () => {
            await useVault.getState().deleteItem(selectedItem.id);
            setSelectedItem(null);
          }}
        />
      )}

      {/* Create/Edit form */}
      {showForm && (
        <VaultItemForm
          editItem={editingItem?.item ?? null}
          onClose={() => { setShowForm(false); setEditingItem(null); }}
          onSaved={() => { setShowForm(false); setEditingItem(null); }}
        />
      )}
    </div>
  );
}
