import React from "react";

interface SectionHeaderProps {
  number: string;
  badge?: string;
  title: string;
  highlight?: string;
  subtitle?: string;
  dark?: boolean;
  centered?: boolean;
  className?: string;
}

export function SectionHeader({
  number,
  badge,
  title,
  highlight,
  subtitle,
  dark = false,
  centered = false,
  className = "",
}: SectionHeaderProps) {
  return (
    <div className={`mb-10 sm:mb-14 ${centered ? "text-center mx-auto max-w-3xl" : "max-w-2xl"} ${className}`}>
      {/* Number and Badge indicator */}
      <div className={`inline-flex items-center gap-2.5 mb-3 px-3 py-1 rounded-full text-xs font-mono font-medium tracking-wider uppercase ${
        dark
          ? "bg-white/10 text-white/80 border border-white/15"
          : "bg-[#03045E]/5 text-[#0077B6] border border-[#03045E]/10"
      }`}>
        <span className="text-[#0077B6] font-bold">{number}</span>
        <span className="w-1 h-1 rounded-full bg-current opacity-40" />
        <span>{badge || "HỆ THỐNG ĐÔ THỊ"}</span>
      </div>

      {/* Main Title */}
      <h2 className={`text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.15] ${
        dark ? "text-white" : "text-[#03045E]"
      }`}>
        {title}{" "}
        {highlight && (
          <span className="bg-gradient-to-r from-[#0077B6] via-[#023E8A] to-[#00B4D8] bg-clip-text text-transparent">
            {highlight}
          </span>
        )}
      </h2>

      {/* Subtitle */}
      {subtitle && (
        <p className={`mt-3 sm:mt-4 text-base sm:text-lg leading-relaxed font-normal ${
          dark ? "text-white/70" : "text-[#5A6E85]"
        }`}>
          {subtitle}
        </p>
      )}
    </div>
  );
}
