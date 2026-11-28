"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import type { LucideIcon } from "lucide-react";

export interface LiquidGlassNavItem {
  label: string;
  href?: string;
  icon: LucideIcon;
  active: boolean;
  accent?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

interface LiquidGlassDockProps {
  items: LiquidGlassNavItem[];
  ariaLabel: string;
  layoutId: string;
}

export function LiquidGlassDock({ items, ariaLabel, layoutId }: LiquidGlassDockProps) {
  const colsClass =
    items.length === 3 ? "grid-cols-3" : items.length === 4 ? "grid-cols-4" : "grid-cols-5";

  return (
    <div
      suppressHydrationWarning
      className="fixed bottom-0 inset-x-0 z-[500] lg:hidden px-3 pb-[max(10px,env(safe-area-inset-bottom))] pointer-events-none"
    >
      <nav
        aria-label={ariaLabel}
        style={{ fontFamily: "var(--font-civic-heading), var(--font-civic-nav), system-ui, sans-serif" }}
        className={`pointer-events-auto relative mx-auto max-w-md rounded-[30px] px-2 py-1.5 grid ${colsClass} items-center overflow-hidden bg-white/58 dark:bg-[#041646]/62 backdrop-blur-2xl backdrop-saturate-[220%] border border-white/85 dark:border-[#90E0EF]/30 shadow-[0_12px_36px_rgba(3,4,94,0.16),0_2px_8px_rgba(0,119,182,0.08),inset_0_1.5px_1px_rgba(255,255,255,0.95),inset_0_-1.5px_2px_rgba(2,62,138,0.1)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.6),inset_0_1.5px_1px_rgba(255,255,255,0.22),inset_0_-1.5px_2px_rgba(0,0,0,0.45)]`}
      >
        {/* Top specular caustic rim */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-5 top-0 h-[1px] bg-gradient-to-r from-transparent via-white to-transparent dark:via-[#90E0EF]/55"
        />

        {items.map((item) => {
          const Icon = item.icon;
          const content = (
            <>
              {item.active && (
                <motion.div
                  layoutId={layoutId}
                  transition={{ type: "spring", stiffness: 460, damping: 32, mass: 0.78 }}
                  className="absolute inset-0 rounded-[23px] bg-gradient-to-b from-white/92 via-[#eef7fd]/78 to-[#d7ecfb]/88 dark:from-[#48CAE4]/32 dark:via-[#0077B6]/36 dark:to-[#023E8A]/58 border border-white/95 dark:border-[#90E0EF]/45 shadow-[0_4px_14px_rgba(0,119,182,0.18),inset_0_2px_3px_rgba(255,255,255,1),inset_0_-2px_4px_rgba(0,119,182,0.16)] dark:shadow-[0_4px_16px_rgba(0,180,216,0.28),inset_0_2px_2px_rgba(255,255,255,0.28),inset_0_-2px_4px_rgba(0,0,0,0.35)]"
                />
              )}

              <motion.div
                animate={{ scale: item.active ? 1.12 : 0.96, y: item.active ? -1.5 : 0 }}
                transition={{ type: "spring", stiffness: 480, damping: 28 }}
                className={`relative z-10 flex flex-col items-center justify-center transition-colors ${
                  item.active
                    ? "text-[#164f86] dark:text-[#90E0EF] font-bold"
                    : item.accent
                      ? "text-[#0077B6] dark:text-[#48CAE4] font-bold"
                      : "text-[#4a5d6e] dark:text-[#bdcce0] font-semibold"
                }`}
              >
                <Icon className={item.active ? "w-[20px] h-[20px]" : "w-[18px] h-[18px]"} aria-hidden="true" />
                <span className={`mt-0.5 leading-tight tracking-[-0.02em] whitespace-nowrap ${item.active ? "text-[10px] sm:text-[11px]" : "text-[9.5px] sm:text-[10px]"}`}>
                  {item.label}
                </span>
              </motion.div>
            </>
          );

          if (item.href) {
            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                aria-label={item.ariaLabel}
                className="relative flex flex-col items-center justify-center min-h-[48px] py-1 px-1 rounded-[23px] select-none"
              >
                {content}
              </Link>
            );
          }

          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              aria-label={item.ariaLabel || item.label}
              className="relative flex flex-col items-center justify-center min-h-[48px] py-1 px-1 rounded-[23px] select-none cursor-pointer"
            >
              {content}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
