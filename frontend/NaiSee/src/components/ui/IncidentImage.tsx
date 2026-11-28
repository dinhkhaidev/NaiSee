"use client";

import React, { useState } from "react";
import { ImageOff, Maximize2 } from "lucide-react";

interface IncidentImageProps {
  src?: string | null;
  alt: string;
  aspectClass?: string;
  fit?: "cover" | "contain";
  onOpenLightbox?: (src: string) => void;
  fallbackLabel?: string;
  className?: string;
}

export function IncidentImage({
  src,
  alt,
  aspectClass = "aspect-[16/9]",
  fit = "cover",
  onOpenLightbox,
  fallbackLabel = "Chưa có hình ảnh",
  className = "",
}: IncidentImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${aspectClass} w-full rounded-lg bg-[var(--tint)] border border-[var(--line)] flex flex-col items-center justify-center gap-1.5 text-[var(--muted)] text-xs p-4 ${className}`}
      >
        <ImageOff className="w-5 h-5 opacity-70" aria-hidden="true" />
        <span>{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <div
      className={`relative ${aspectClass} w-full rounded-lg overflow-hidden bg-[var(--tint)] border border-[var(--line)] group ${className}`}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`w-full h-full ${fit === "contain" ? "object-contain" : "object-cover"}`}
      />
      {onOpenLightbox && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onOpenLightbox(src);
          }}
          aria-label="Phóng to ảnh"
          title="Phóng to ảnh"
          className="absolute bottom-2.5 right-2.5 w-10 h-10 rounded-md bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
