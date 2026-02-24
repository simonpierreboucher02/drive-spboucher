"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { X, Download, AlertCircle } from "lucide-react";
import type { NodeData } from "./context-menu";
import { getMimeCategory, getFileExtension, isCodeFile, isOfficeFile } from "@/lib/utils";

const ImageViewer = dynamic(() => import("./image-viewer"), {
  ssr: false,
  loading: () => <ViewerLoading />,
});

const PdfViewer = dynamic(() => import("./pdf-viewer"), {
  ssr: false,
  loading: () => <ViewerLoading />,
});

const CodeViewer = dynamic(() => import("./code-viewer"), {
  ssr: false,
  loading: () => <ViewerLoading />,
});

const MarkdownViewer = dynamic(() => import("./markdown-viewer"), {
  ssr: false,
  loading: () => <ViewerLoading />,
});

const OfficeViewer = dynamic(() => import("./office-viewer"), {
  ssr: false,
  loading: () => <ViewerLoading />,
});

function ViewerLoading() {
  return (
    <div className="flex items-center justify-center h-full">
      <div className="animate-spin w-8 h-8 border-2 border-white border-t-transparent rounded-full" />
    </div>
  );
}

interface PreviewModalProps {
  node: NodeData;
  onClose: () => void;
}

export function PreviewModal({ node, onClose }: PreviewModalProps) {
  const category = getMimeCategory(node.mimeType);
  const previewUrl = `/api/files/${node.id}/preview`;
  const ext = getFileExtension(node.name).toLowerCase();
  const isCode = isCodeFile(ext);
  const isMarkdown = ext === ".md" || ext === ".markdown";
  const isOffice = isOfficeFile(ext);
  const [mediaError, setMediaError] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex flex-col">
      <div className="flex items-center justify-between p-4 shrink-0">
        <h3 className="text-white font-medium truncate">{node.name}</h3>
        <div className="flex items-center gap-2">
          <a
            href={`/api/files/${node.id}/download`}
            className="text-white/80 hover:text-white p-2"
          >
            <Download className="w-5 h-5" />
          </a>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-2"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-4 overflow-auto min-h-0">
        {category === "image" && (
          <ImageViewer url={previewUrl} fileName={node.name} />
        )}

        {category === "video" && !mediaError && (
          <video
            src={previewUrl}
            controls
            className="max-w-full max-h-full"
            onError={() => setMediaError(true)}
          >
            Votre navigateur ne supporte pas la lecture vidéo.
          </video>
        )}

        {category === "audio" && !mediaError && (
          <div className="w-full max-w-md">
            <audio
              src={previewUrl}
              controls
              className="w-full"
              onError={() => setMediaError(true)}
            >
              Votre navigateur ne supporte pas la lecture audio.
            </audio>
          </div>
        )}

        {(category === "video" || category === "audio") && mediaError && (
          <div className="flex flex-col items-center text-white">
            <AlertCircle className="w-10 h-10 mb-3 text-red-400" />
            <p className="text-sm mb-1">
              Impossible de lire ce fichier {category === "video" ? "vidéo" : "audio"}
            </p>
            <a
              href={`/api/files/${node.id}/download`}
              className="inline-flex items-center gap-2 mt-3 px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm"
            >
              <Download className="w-4 h-4" />
              Télécharger
            </a>
          </div>
        )}

        {category === "pdf" && (
          <PdfViewer url={previewUrl} fileName={node.name} />
        )}

        {isMarkdown && (
          <MarkdownViewer nodeId={node.id} fileName={node.name} />
        )}

        {isCode && !isMarkdown && (
          <CodeViewer nodeId={node.id} fileName={node.name} />
        )}

        {isOffice && (
          <OfficeViewer
            nodeId={node.id}
            fileName={node.name}
            mimeType={node.mimeType || ""}
          />
        )}

        {(category === "text" || category === "code") &&
          !isCode &&
          !isMarkdown &&
          !isOffice && <TextPreview url={previewUrl} />}

        {category === "other" && !isCode && !isMarkdown && !isOffice && (
          <div className="text-center text-white">
            <p className="text-lg mb-4">
              Aperçu non disponible pour ce type de fichier
            </p>
            <a
              href={`/api/files/${node.id}/download`}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--primary)] text-white rounded-lg"
            >
              <Download className="w-4 h-4" />
              Télécharger
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

function TextPreview({ url }: { url: string }) {
  const [content, setContent] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(url)
      .then((r) => r.text())
      .then((text) => {
        setContent(text);
        setLoading(false);
      })
      .catch(() => {
        setContent("Erreur de chargement");
        setLoading(false);
      });
  }, [url]);

  if (loading) {
    return <p className="text-white">Chargement...</p>;
  }

  return (
    <pre className="w-full max-w-4xl max-h-full overflow-auto bg-gray-900 text-gray-100 p-4 rounded-lg text-sm font-mono whitespace-pre-wrap">
      {content}
    </pre>
  );
}
