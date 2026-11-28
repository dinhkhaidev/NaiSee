"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

interface ImageLightboxProps {
  src: string | null;
  alt?: string;
  caption?: string;
  onClose: () => void;
}

export function ImageLightbox({ src, alt = "Ảnh hiện trường", caption, onClose }: ImageLightboxProps) {
  useEffect(() => {
    if (!src) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onClick={onClose}
      className="fixed inset-0 z-[9999] bg-black/88 backdrop-blur-sm flex flex-col items-center justify-center p-4 cursor-pointer"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng xem ảnh"
        className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
      >
        <X className="w-6 h-6" />
      </button>

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-w-5xl max-h-[82vh] w-full flex flex-col items-center justify-center cursor-default"
      >
        <img
          src={src}
          alt={alt}
          className="max-w-full max-h-[78vh] object-contain rounded-lg shadow-2xl"
        />
        {caption && (
          <p className="mt-3 px-3 py-1 rounded-full bg-black/60 text-white text-xs sm:text-sm">
            {caption}
          </p>
        )}
      </div>
    </div>
  );
}
