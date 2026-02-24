"use client";

import { useState, useEffect } from "react";
import { Download } from "lucide-react";
import DOMPurify from "isomorphic-dompurify";

interface OfficeViewerProps {
  nodeId: string;
  fileName: string;
  mimeType: string;
}

export default function OfficeViewer({
  nodeId,
  fileName,
  mimeType,
}: OfficeViewerProps) {
  const ext = fileName.split(".").pop()?.toLowerCase();

  if (ext === "docx" || mimeType.includes("wordprocessingml")) {
    return <DocxViewer nodeId={nodeId} fileName={fileName} />;
  }
  if (ext === "xlsx" || ext === "xls" || mimeType.includes("spreadsheetml")) {
    return <XlsxViewer nodeId={nodeId} fileName={fileName} />;
  }
  if (ext === "pptx" || mimeType.includes("presentationml")) {
    return <PptxViewer nodeId={nodeId} fileName={fileName} />;
  }

  return (
    <div className="text-center text-white">
      <p>Format Office non supporté</p>
      <a
        href={`/api/files/${nodeId}/download`}
        className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm"
      >
        <Download className="w-4 h-4" />
        Télécharger
      </a>
    </div>
  );
}

function DocxViewer({
  nodeId,
  fileName,
}: {
  nodeId: string;
  fileName: string;
}) {
  const [html, setHtml] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/files/${nodeId}/render?format=html`)
      .then((r) => {
        if (!r.ok) throw new Error("Erreur de rendu");
        return r.text();
      })
      .then((h) => {
        setHtml(DOMPurify.sanitize(h));
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [nodeId]);

  if (loading)
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-2 border-white border-t-transparent rounded-full" />
      </div>
    );
  if (error)
    return <p className="text-white text-center">{error}</p>;

  return (
    <div className="w-full max-w-4xl h-full overflow-auto">
      <div className="bg-white rounded-lg p-8 shadow-lg min-h-full">
        <div
          className="prose prose-sm max-w-none text-gray-900"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </div>
  );
}

interface SheetData {
  name: string;
  data: (string | number | null)[][];
}

function XlsxViewer({
  nodeId,
  fileName,
}: {
  nodeId: string;
  fileName: string;
}) {
  const [sheets, setSheets] = useState<SheetData[]>([]);
  const [activeSheet, setActiveSheet] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/files/${nodeId}/render?format=json`)
      .then((r) => {
        if (!r.ok) throw new Error("Erreur de rendu");
        return r.json();
      })
      .then((data) => {
        setSheets(data.sheets || []);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [nodeId]);

  if (loading)
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-2 border-white border-t-transparent rounded-full" />
      </div>
    );
  if (error)
    return <p className="text-white text-center">{error}</p>;
  if (sheets.length === 0)
    return <p className="text-white text-center">Fichier vide</p>;

  const sheet = sheets[activeSheet];

  return (
    <div className="w-full h-full flex flex-col max-w-6xl">
      {/* Sheet tabs */}
      {sheets.length > 1 && (
        <div className="flex gap-0.5 mb-2 overflow-x-auto">
          {sheets.map((s, i) => (
            <button
              key={i}
              onClick={() => setActiveSheet(i)}
              className={`px-3 py-1 text-xs rounded-t-lg whitespace-nowrap ${
                i === activeSheet
                  ? "bg-white text-gray-900 font-medium"
                  : "bg-white/20 text-white/80 hover:bg-white/30"
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      {/* Table */}
      <div className="flex-1 overflow-auto bg-white rounded-lg">
        <table className="border-collapse text-xs text-gray-900 w-full">
          <tbody>
            {sheet.data.map((row, ri) => (
              <tr key={ri} className={ri === 0 ? "bg-gray-100 font-medium" : "hover:bg-gray-50"}>
                <td className="border border-gray-200 px-1 py-0.5 text-center text-gray-400 bg-gray-50 w-10">
                  {ri + 1}
                </td>
                {row.map((cell, ci) => (
                  <td
                    key={ci}
                    className="border border-gray-200 px-2 py-1 whitespace-nowrap max-w-[200px] truncate"
                  >
                    {cell != null ? String(cell) : ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {sheet.data.length >= 1000 && (
          <p className="text-center text-gray-400 text-xs py-2">
            Affichage limité à 1000 lignes
          </p>
        )}
      </div>
    </div>
  );
}

function PptxViewer({
  nodeId,
  fileName,
}: {
  nodeId: string;
  fileName: string;
}) {
  return (
    <div className="text-center text-white">
      <p className="mb-2">Aperçu PowerPoint limité</p>
      <p className="text-sm text-white/60 mb-4">
        Téléchargez le fichier pour le contenu complet.
      </p>
      <a
        href={`/api/files/${nodeId}/download`}
        className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm"
      >
        <Download className="w-4 h-4" />
        Télécharger {fileName}
      </a>
    </div>
  );
}
