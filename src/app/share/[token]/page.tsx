"use client";

import { useState, useEffect, use } from "react";
import {
  Download,
  File,
  Folder,
  Image,
  FileText,
  Film,
  Music,
  Loader2,
  AlertCircle,
  Clock,
} from "lucide-react";
import { SharePassword } from "@/components/share-password";

interface ShareInfo {
  name: string;
  type: string;
  size: number;
  mimeType: string | null;
  hasPassword: boolean;
  expired: boolean;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 o";
  const k = 1024;
  const sizes = ["o", "Ko", "Mo", "Go", "To"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function getFileIcon(type: string, mimeType: string | null) {
  if (type === "folder") return Folder;
  if (mimeType?.startsWith("image/")) return Image;
  if (mimeType?.startsWith("video/")) return Film;
  if (mimeType?.startsWith("audio/")) return Music;
  if (mimeType === "application/pdf") return FileText;
  return File;
}

function isPreviewable(mimeType: string | null): boolean {
  if (!mimeType) return false;
  return (
    mimeType.startsWith("image/") ||
    mimeType.startsWith("video/") ||
    mimeType.startsWith("audio/") ||
    mimeType === "application/pdf"
  );
}

export default function SharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const [info, setInfo] = useState<ShareInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [needsPassword, setNeedsPassword] = useState(false);

  useEffect(() => {
    fetchInfo();
  }, [token]);

  async function fetchInfo() {
    setLoading(true);
    try {
      const res = await fetch(`/api/share/${token}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Lien invalide");
        return;
      }

      if (data.expired) {
        setError("Ce lien a expiré");
        return;
      }

      setInfo(data);

      if (data.hasPassword) {
        setNeedsPassword(true);
      }
    } catch {
      setError("Erreur de connexion");
    } finally {
      setLoading(false);
    }
  }

  function getDownloadUrl() {
    let url = `/api/share/${token}/download`;
    if (sessionToken) {
      url += `?st=${encodeURIComponent(sessionToken)}`;
    }
    return url;
  }

  function getPreviewUrl() {
    return getDownloadUrl();
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto mb-4">
            {error.includes("expiré") ? (
              <Clock className="w-8 h-8 text-red-500" />
            ) : (
              <AlertCircle className="w-8 h-8 text-red-500" />
            )}
          </div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
            {error.includes("expiré") ? "Lien expiré" : "Lien invalide"}
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">
            {error}
          </p>
        </div>
      </div>
    );
  }

  if (needsPassword && !sessionToken) {
    return (
      <SharePassword
        token={token}
        onVerified={(st) => {
          setSessionToken(st);
          setNeedsPassword(false);
        }}
      />
    );
  }

  if (!info) return null;

  const IconComponent = getFileIcon(info.type, info.mimeType);
  const canPreview = info.type === "file" && isPreviewable(info.mimeType);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <span className="text-white text-sm font-bold">D</span>
            </div>
            <span className="font-semibold text-gray-900 dark:text-gray-100">
              Mon Drive
            </span>
          </div>
          <span className="text-xs text-gray-400">Lien de partage</span>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          {/* File info */}
          <div className="p-6 flex items-center gap-4 border-b border-gray-200 dark:border-gray-700">
            <div className="w-12 h-12 rounded-lg bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center shrink-0">
              <IconComponent className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100 truncate">
                {info.name}
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {info.type === "folder"
                  ? "Dossier"
                  : `${info.mimeType?.split("/")[1]?.toUpperCase() || "Fichier"} — ${formatFileSize(info.size)}`}
              </p>
            </div>
            <a
              href={getDownloadUrl()}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium shrink-0"
            >
              <Download className="w-4 h-4" />
              Télécharger{info.type === "folder" ? " (ZIP)" : ""}
            </a>
          </div>

          {/* Preview */}
          {canPreview && (
            <div className="p-6">
              {info.mimeType?.startsWith("image/") && (
                <div className="flex justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getPreviewUrl()}
                    alt={info.name}
                    className="max-w-full max-h-[60vh] rounded-lg object-contain"
                  />
                </div>
              )}

              {info.mimeType?.startsWith("video/") && (
                <video
                  src={getPreviewUrl()}
                  controls
                  className="w-full max-h-[60vh] rounded-lg"
                >
                  Votre navigateur ne supporte pas la lecture vidéo.
                </video>
              )}

              {info.mimeType?.startsWith("audio/") && (
                <audio
                  src={getPreviewUrl()}
                  controls
                  className="w-full"
                >
                  Votre navigateur ne supporte pas la lecture audio.
                </audio>
              )}

              {info.mimeType === "application/pdf" && (
                <iframe
                  src={getPreviewUrl()}
                  className="w-full h-[70vh] rounded-lg border border-gray-200 dark:border-gray-700"
                  title={info.name}
                />
              )}
            </div>
          )}

          {/* Folder info */}
          {info.type === "folder" && (
            <div className="p-6 text-center text-gray-500 dark:text-gray-400">
              <Folder className="w-16 h-16 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
              <p className="text-sm">
                Cliquez sur &quot;Télécharger (ZIP)&quot; pour obtenir le contenu de ce dossier.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
