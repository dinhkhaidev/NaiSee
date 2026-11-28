import React from "react";

interface GlassPanelProps {
  children: React.ReactNode;
  className?: string;
  dark?: boolean;
  intensity?: "light" | "medium" | "heavy";
  interactive?: boolean;
}

export function GlassPanel({
  children,
  className = "",
  dark = false,
  intensity = "medium",
  interactive = false,
}: GlassPanelProps) {
  const blurMap = {
    light: "backdrop-blur-md",
    medium: "backdrop-blur-xl",
    heavy: "backdrop-blur-2xl",
  };

  const baseClasses = dark
    ? `bg-[#071B33]/80 ${blurMap[intensity]} border border-white/10 text-white shadow-2xl shadow-black/40`
    : `bg-white/80 ${blurMap[intensity]} border border-white/60 text-[#071B33] shadow-xl shadow-[#071B33]/5`;

  const hoverClasses = interactive
    ? "transition-all duration-300 hover:shadow-2xl hover:border-white/40 hover:-translate-y-0.5"
    : "";

  return (
    <div className={`relative rounded-2xl overflow-hidden ${baseClasses} ${hoverClasses} ${className}`}>
      {/* Specular rim highlight */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />
      {children}
    </div>
  );
}
