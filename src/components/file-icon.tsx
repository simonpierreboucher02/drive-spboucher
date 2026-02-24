"use client";

import {
  File,
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  FileCode,
  FileSpreadsheet,
  Folder,
  FileArchive,
} from "lucide-react";

interface FileIconProps {
  type: string;
  mimeType?: string | null;
  className?: string;
}

export function FileIcon({ type, mimeType, className = "w-5 h-5" }: FileIconProps) {
  if (type === "folder") {
    return <Folder className={`${className} text-blue-500`} />;
  }

  if (!mimeType) return <File className={`${className} text-gray-400`} />;

  if (mimeType.startsWith("image/"))
    return <FileImage className={`${className} text-green-500`} />;
  if (mimeType.startsWith("video/"))
    return <FileVideo className={`${className} text-purple-500`} />;
  if (mimeType.startsWith("audio/"))
    return <FileAudio className={`${className} text-pink-500`} />;
  if (mimeType === "application/pdf")
    return <FileText className={`${className} text-red-500`} />;
  if (mimeType.startsWith("text/"))
    return <FileCode className={`${className} text-yellow-500`} />;
  if (
    mimeType.includes("spreadsheet") ||
    mimeType.includes("excel") ||
    mimeType.includes("csv")
  )
    return <FileSpreadsheet className={`${className} text-emerald-500`} />;
  if (
    mimeType.includes("zip") ||
    mimeType.includes("rar") ||
    mimeType.includes("tar") ||
    mimeType.includes("gzip")
  )
    return <FileArchive className={`${className} text-orange-500`} />;
  if (
    mimeType.includes("javascript") ||
    mimeType.includes("json") ||
    mimeType.includes("xml") ||
    mimeType.includes("yaml") ||
    mimeType.includes("typescript")
  )
    return <FileCode className={`${className} text-yellow-500`} />;

  return <File className={`${className} text-gray-400`} />;
}
