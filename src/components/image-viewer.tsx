"use client";

import { useState, useRef, useCallback } from "react";
import { ZoomIn, ZoomOut, RotateCw, RotateCcw, Maximize, AlertCircle } from "lucide-react";

interface ImageViewerProps {
  url: string;
  fileName: string;
}

export default function ImageViewer({ url, fileName }: ImageViewerProps) {
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState(false);
  const lastPos = useRef({ x: 0, y: 0 });

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      setScale((s) => Math.max(0.1, Math.min(10, s + delta)));
    },
    []
  );

  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale <= 1) return;
    setDragging(true);
    lastPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    lastPos.current = { x: e.clientX, y: e.clientY };
    setTranslate((t) => ({ x: t.x + dx, y: t.y + dy }));
  };

  const handleMouseUp = () => setDragging(false);

  const reset = () => {
    setScale(1);
    setRotation(0);
    setTranslate({ x: 0, y: 0 });
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-white">
        <AlertCircle className="w-10 h-10 mb-3 text-red-400" />
        <p className="text-sm">Impossible de charger l&apos;image</p>
        <p className="text-xs text-white/60 mt-1">{fileName}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center w-full h-full">
      {/* Controls */}
      <div className="flex items-center gap-1 mb-3 bg-black/40 rounded-lg px-2 py-1">
        <button onClick={() => setScale((s) => Math.max(0.1, s - 0.25))} className="p-1.5 text-white/80 hover:text-white">
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="text-white text-xs min-w-[3rem] text-center">
          {Math.round(scale * 100)}%
        </span>
        <button onClick={() => setScale((s) => Math.min(10, s + 0.25))} className="p-1.5 text-white/80 hover:text-white">
          <ZoomIn className="w-4 h-4" />
        </button>
        <div className="w-px h-4 bg-white/20 mx-1" />
        <button onClick={() => setRotation((r) => r - 90)} className="p-1.5 text-white/80 hover:text-white">
          <RotateCcw className="w-4 h-4" />
        </button>
        <button onClick={() => setRotation((r) => r + 90)} className="p-1.5 text-white/80 hover:text-white">
          <RotateCw className="w-4 h-4" />
        </button>
        <div className="w-px h-4 bg-white/20 mx-1" />
        <button onClick={reset} className="p-1.5 text-white/80 hover:text-white">
          <Maximize className="w-4 h-4" />
        </button>
      </div>

      {/* Image */}
      <div
        className="flex-1 overflow-hidden flex items-center justify-center w-full"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{ cursor: scale > 1 ? (dragging ? "grabbing" : "grab") : "default" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={fileName}
          className="max-w-full max-h-full select-none"
          style={{
            transform: `translate(${translate.x}px, ${translate.y}px) scale(${scale}) rotate(${rotation}deg)`,
            transition: dragging ? "none" : "transform 0.15s ease",
          }}
          draggable={false}
          onError={() => setError(true)}
        />
      </div>
    </div>
  );
}
