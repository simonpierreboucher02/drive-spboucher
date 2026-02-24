"use client";

import { useState, useCallback } from "react";
import { Upload, X, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { formatFileSize } from "@/lib/utils";

interface UploadItem {
  file: File;
  progress: number;
  status: "pending" | "uploading" | "done" | "error";
  error?: string;
}

interface UploadZoneProps {
  parentId: string | null;
  onUploadComplete: () => void;
}

export function UploadZone({ parentId, onUploadComplete }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [showQueue, setShowQueue] = useState(false);

  const uploadFile = useCallback(
    async (file: File, index: number) => {
      setUploads((prev) =>
        prev.map((u, i) =>
          i === index ? { ...u, status: "uploading" as const, progress: 0 } : u
        )
      );

      try {
        const CHUNK_SIZE = 50 * 1024 * 1024;

        if (file.size <= CHUNK_SIZE) {
          // Simple upload for small files
          const formData = new FormData();
          formData.append("file", file);
          if (parentId) formData.append("parentId", parentId);

          const res = await fetch("/api/upload/simple", {
            method: "POST",
            body: formData,
          });

          if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error || "Erreur d'upload");
          }

          setUploads((prev) =>
            prev.map((u, i) =>
              i === index
                ? { ...u, status: "done" as const, progress: 100 }
                : u
            )
          );
        } else {
          // Chunked upload
          const initRes = await fetch("/api/upload/init", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fileName: file.name,
              mimeType: file.type,
              totalSize: file.size,
              parentId,
              chunkSize: CHUNK_SIZE,
            }),
          });

          if (!initRes.ok) throw new Error("Erreur d'initialisation");

          const { uploadId, totalChunks } = await initRes.json();

          for (let i = 0; i < totalChunks; i++) {
            const start = i * CHUNK_SIZE;
            const end = Math.min(start + CHUNK_SIZE, file.size);
            const chunk = file.slice(start, end);

            const chunkRes = await fetch(
              `/api/upload/${uploadId}/chunk?index=${i}`,
              {
                method: "PUT",
                body: chunk,
              }
            );

            if (!chunkRes.ok) throw new Error(`Erreur chunk ${i}`);

            setUploads((prev) =>
              prev.map((u, idx) =>
                idx === index
                  ? {
                      ...u,
                      progress: Math.round(((i + 1) / totalChunks) * 100),
                    }
                  : u
              )
            );
          }

          const completeRes = await fetch(
            `/api/upload/${uploadId}/complete`,
            { method: "POST" }
          );

          if (!completeRes.ok) throw new Error("Erreur de finalisation");

          setUploads((prev) =>
            prev.map((u, i) =>
              i === index
                ? { ...u, status: "done" as const, progress: 100 }
                : u
            )
          );
        }

        onUploadComplete();
      } catch (err) {
        setUploads((prev) =>
          prev.map((u, i) =>
            i === index
              ? {
                  ...u,
                  status: "error" as const,
                  error: err instanceof Error ? err.message : "Erreur",
                }
              : u
          )
        );
      }
    },
    [parentId, onUploadComplete]
  );

  const handleFiles = useCallback(
    (files: FileList | File[]) => {
      const newUploads: UploadItem[] = Array.from(files).map((file) => ({
        file,
        progress: 0,
        status: "pending" as const,
      }));

      setUploads((prev) => [...prev, ...newUploads]);
      setShowQueue(true);

      const startIndex = uploads.length;
      newUploads.forEach((_, i) => {
        uploadFile(
          Array.from(files)[i],
          startIndex + i
        );
      });
    },
    [uploads.length, uploadFile]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const clearCompleted = () => {
    setUploads((prev) => prev.filter((u) => u.status !== "done" && u.status !== "error"));
    if (uploads.every((u) => u.status === "done" || u.status === "error")) {
      setShowQueue(false);
    }
  };

  const activeUploads = uploads.filter((u) => u.status === "uploading").length;
  const completedUploads = uploads.filter((u) => u.status === "done").length;

  return (
    <>
      {/* Drop zone overlay */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          ${isDragging ? "fixed inset-0 z-30 bg-[var(--primary)]/10 border-2 border-dashed border-[var(--primary)] flex items-center justify-center" : "hidden"}
        `}
      >
        <div className="text-center">
          <Upload className="w-12 h-12 text-[var(--primary)] mx-auto mb-2" />
          <p className="text-lg font-medium text-[var(--primary)]">
            Déposez vos fichiers ici
          </p>
        </div>
      </div>

      {/* Hidden file input */}
      <input
        type="file"
        multiple
        id="file-upload-input"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Upload queue */}
      {showQueue && uploads.length > 0 && (
        <div className="fixed bottom-16 md:bottom-4 right-4 w-80 bg-[var(--card)] border border-[var(--border)] rounded-lg shadow-lg z-50 max-h-80 flex flex-col">
          <div className="flex items-center justify-between p-3 border-b border-[var(--border)]">
            <span className="text-sm font-medium text-[var(--foreground)]">
              {activeUploads > 0
                ? `Upload en cours (${completedUploads}/${uploads.length})`
                : `Upload terminé (${completedUploads}/${uploads.length})`}
            </span>
            <div className="flex gap-1">
              {activeUploads === 0 && (
                <button
                  onClick={clearCompleted}
                  className="text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                >
                  Effacer
                </button>
              )}
              <button
                onClick={() => setShowQueue(false)}
                className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="overflow-y-auto flex-1">
            {uploads.map((upload, i) => (
              <div
                key={i}
                className="px-3 py-2 border-b border-[var(--border)] last:border-0"
              >
                <div className="flex items-center gap-2">
                  {upload.status === "uploading" && (
                    <Loader2 className="w-4 h-4 text-[var(--primary)] animate-spin shrink-0" />
                  )}
                  {upload.status === "done" && (
                    <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
                  )}
                  {upload.status === "error" && (
                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  )}
                  {upload.status === "pending" && (
                    <div className="w-4 h-4 rounded-full border-2 border-[var(--border)] shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs truncate text-[var(--foreground)]">
                      {upload.file.name}
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      {formatFileSize(upload.file.size)}
                    </p>
                  </div>
                </div>
                {upload.status === "uploading" && (
                  <div className="mt-1 h-1 bg-[var(--muted)] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[var(--primary)] transition-all duration-300"
                      style={{ width: `${upload.progress}%` }}
                    />
                  </div>
                )}
                {upload.status === "error" && (
                  <p className="text-xs text-red-500 mt-1">{upload.error}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
