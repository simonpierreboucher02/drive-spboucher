"use client";

import { useState, useEffect, useCallback } from "react";
import { Save, Edit3, Eye, AlertTriangle } from "lucide-react";
import { getFileExtension, getMonacoLanguage, formatFileSize } from "@/lib/utils";

let MonacoEditor: React.ComponentType<{
  height: string;
  language: string;
  value: string;
  theme: string;
  onChange?: (value: string | undefined) => void;
  options: Record<string, unknown>;
}> | null = null;

interface CodeViewerProps {
  nodeId: string;
  fileName: string;
  readOnly?: boolean;
  onSave?: () => void;
}

export default function CodeViewer({
  nodeId,
  fileName,
  readOnly: initialReadOnly = true,
  onSave,
}: CodeViewerProps) {
  const [content, setContent] = useState<string>("");
  const [editedContent, setEditedContent] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [readOnly, setReadOnly] = useState(initialReadOnly);
  const [error, setError] = useState<string | null>(null);
  const [tooLarge, setTooLarge] = useState<{ size: number } | null>(null);
  const [monacoLoaded, setMonacoLoaded] = useState(false);
  const [dirty, setDirty] = useState(false);

  const ext = getFileExtension(fileName);
  const language = getMonacoLanguage(ext);

  // Load Monaco
  useEffect(() => {
    import("@monaco-editor/react").then((mod) => {
      MonacoEditor = mod.default;
      setMonacoLoaded(true);
    });
  }, []);

  // Load content
  useEffect(() => {
    async function load() {
      setLoading(true);
      const res = await fetch(`/api/files/${nodeId}/content`);
      if (res.status === 413) {
        const data = await res.json();
        setTooLarge({ size: data.size });
        setLoading(false);
        return;
      }
      if (!res.ok) {
        setError("Erreur de chargement");
        setLoading(false);
        return;
      }
      const text = await res.text();
      setContent(text);
      setEditedContent(text);
      setLoading(false);
    }
    load();
  }, [nodeId]);

  async function loadForce() {
    setLoading(true);
    setTooLarge(null);
    const res = await fetch(`/api/files/${nodeId}/content?force=true`);
    if (!res.ok) {
      setError("Erreur de chargement");
      setLoading(false);
      return;
    }
    const text = await res.text();
    setContent(text);
    setEditedContent(text);
    setLoading(false);
  }

  const handleSave = useCallback(async () => {
    setSaving(true);
    const res = await fetch(`/api/files/${nodeId}/content`, {
      method: "PUT",
      headers: { "Content-Type": "text/plain" },
      body: editedContent,
    });
    if (res.ok) {
      setContent(editedContent);
      setDirty(false);
      onSave?.();
    }
    setSaving(false);
  }, [nodeId, editedContent, onSave]);

  // Keyboard shortcut
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "s" && !readOnly) {
        e.preventDefault();
        handleSave();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSave, readOnly]);

  const isDark =
    typeof document !== "undefined" &&
    document.documentElement.getAttribute("data-theme") === "dark";

  if (tooLarge) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-white">
        <AlertTriangle className="w-10 h-10 text-yellow-400" />
        <p>Fichier volumineux ({formatFileSize(tooLarge.size)})</p>
        <button
          onClick={loadForce}
          className="px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm"
        >
          Ouvrir quand même
        </button>
      </div>
    );
  }

  if (loading || !monacoLoaded) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-2 border-white border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return <p className="text-white text-center">{error}</p>;
  }

  return (
    <div className="flex flex-col w-full h-full max-w-6xl">
      {/* Toolbar */}
      <div className="flex items-center gap-2 mb-2 bg-black/40 rounded-lg px-3 py-1.5">
        <span className="text-white/60 text-xs">{language}</span>
        <div className="flex-1" />
        <button
          onClick={() => {
            setReadOnly(!readOnly);
            if (readOnly) setEditedContent(content);
          }}
          className="flex items-center gap-1 px-2 py-1 text-xs rounded text-white/80 hover:text-white bg-white/10"
        >
          {readOnly ? <Edit3 className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
          {readOnly ? "Modifier" : "Lecture"}
        </button>
        {!readOnly && (
          <button
            onClick={handleSave}
            disabled={saving || !dirty}
            className="flex items-center gap-1 px-2 py-1 text-xs rounded bg-[var(--primary)] text-white disabled:opacity-50"
          >
            <Save className="w-3 h-3" />
            {saving ? "..." : "Sauver"}
          </button>
        )}
      </div>

      {/* Editor */}
      <div className="flex-1 rounded-lg overflow-hidden border border-white/10">
        {MonacoEditor && (
          <MonacoEditor
            height="100%"
            language={language}
            value={readOnly ? content : editedContent}
            theme={isDark ? "vs-dark" : "vs"}
            onChange={(value) => {
              if (!readOnly && value !== undefined) {
                setEditedContent(value);
                setDirty(value !== content);
              }
            }}
            options={{
              readOnly,
              minimap: { enabled: false },
              fontSize: 13,
              lineNumbers: "on",
              wordWrap: "on",
              scrollBeyondLastLine: false,
              padding: { top: 8 },
            }}
          />
        )}
      </div>
    </div>
  );
}
