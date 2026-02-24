"use client";

import { useState, useEffect, useMemo } from "react";
import { Edit3, Eye, Save } from "lucide-react";
import DOMPurify from "isomorphic-dompurify";

interface MarkdownViewerProps {
  nodeId: string;
  fileName: string;
}

// Minimal markdown parser (no external dep needed)
function parseMarkdown(md: string): string {
  let html = md
    // Escape HTML
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    // Headers
    .replace(/^######\s+(.+)$/gm, "<h6>$1</h6>")
    .replace(/^#####\s+(.+)$/gm, "<h5>$1</h5>")
    .replace(/^####\s+(.+)$/gm, "<h4>$1</h4>")
    .replace(/^###\s+(.+)$/gm, "<h3>$1</h3>")
    .replace(/^##\s+(.+)$/gm, "<h2>$1</h2>")
    .replace(/^#\s+(.+)$/gm, "<h1>$1</h1>")
    // Bold/Italic
    .replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    // Code blocks
    .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code class="language-$1">$2</code></pre>')
    // Inline code
    .replace(/`(.+?)`/g, "<code>$1</code>")
    // Links
    .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    // Images
    .replace(/!\[(.+?)\]\((.+?)\)/g, '<img alt="$1" src="$2" />')
    // Horizontal rule
    .replace(/^---$/gm, "<hr>")
    // Unordered lists
    .replace(/^[\-\*]\s+(.+)$/gm, "<li>$1</li>")
    // Ordered lists
    .replace(/^\d+\.\s+(.+)$/gm, "<li>$1</li>")
    // Blockquotes
    .replace(/^>\s+(.+)$/gm, "<blockquote>$1</blockquote>")
    // Paragraphs
    .replace(/\n\n/g, "</p><p>")
    // Line breaks
    .replace(/\n/g, "<br>");

  // Wrap list items
  html = html.replace(/(<li>[\s\S]*?<\/li>)/, "<ul>$1</ul>");
  // Clean up double ul tags
  html = html.replace(/<\/ul>\s*<ul>/g, "");

  return `<p>${html}</p>`;
}

export default function MarkdownViewer({ nodeId, fileName }: MarkdownViewerProps) {
  const [content, setContent] = useState("");
  const [editedContent, setEditedContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    fetch(`/api/files/${nodeId}/content`)
      .then((r) => r.text())
      .then((text) => {
        setContent(text);
        setEditedContent(text);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [nodeId]);

  const renderedHtml = useMemo(
    () => DOMPurify.sanitize(parseMarkdown(editing ? editedContent : content)),
    [editing, editedContent, content]
  );

  async function handleSave() {
    setSaving(true);
    const res = await fetch(`/api/files/${nodeId}/content`, {
      method: "PUT",
      headers: { "Content-Type": "text/plain" },
      body: editedContent,
    });
    if (res.ok) {
      setContent(editedContent);
      setDirty(false);
    }
    setSaving(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-2 border-white border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full h-full max-w-4xl">
      {/* Toolbar */}
      <div className="flex items-center gap-2 mb-2 bg-black/40 rounded-lg px-3 py-1.5">
        <span className="text-white/60 text-xs">{fileName}</span>
        <div className="flex-1" />
        <button
          onClick={() => {
            setEditing(!editing);
            if (!editing) setEditedContent(content);
          }}
          className="flex items-center gap-1 px-2 py-1 text-xs rounded text-white/80 hover:text-white bg-white/10"
        >
          {editing ? <Eye className="w-3 h-3" /> : <Edit3 className="w-3 h-3" />}
          {editing ? "Aperçu" : "Modifier"}
        </button>
        {editing && (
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

      {/* Content */}
      <div className="flex-1 overflow-auto rounded-lg">
        {editing ? (
          <div className="flex h-full gap-2">
            <textarea
              value={editedContent}
              onChange={(e) => {
                setEditedContent(e.target.value);
                setDirty(e.target.value !== content);
              }}
              className="flex-1 bg-gray-900 text-gray-100 p-4 rounded-lg text-sm font-mono resize-none focus:outline-none"
            />
            <div
              className="flex-1 bg-white dark:bg-gray-900 p-4 rounded-lg text-sm overflow-auto prose prose-sm dark:prose-invert max-w-none"
              dangerouslySetInnerHTML={{ __html: renderedHtml }}
            />
          </div>
        ) : (
          <div
            className="bg-white dark:bg-gray-900 p-6 rounded-lg text-sm overflow-auto prose prose-sm dark:prose-invert max-w-none h-full"
            style={{ color: "#e2e8f0" }}
            dangerouslySetInnerHTML={{ __html: renderedHtml }}
          />
        )}
      </div>
    </div>
  );
}
