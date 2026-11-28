"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardCheck, History, User } from "lucide-react";
import { LiquidGlassDock, type LiquidGlassNavItem } from "@/components/ui/LiquidGlassDock";
import styles from "@/app/volunteer/volunteer.module.css";

const VOLUNTEER_NAV_ITEMS = [
  { label: "Nhiệm vụ", shortLabel: "Nhiệm vụ", href: "/volunteer", icon: ClipboardCheck },
  { label: "Lịch sử xác minh", shortLabel: "Lịch sử", href: "/volunteer/history", icon: History },
  { label: "Cá nhân", shortLabel: "Cá nhân", href: "/volunteer/profile", icon: User },
] as const;

function isVolunteerRouteActive(pathname: string, href: string) {
  if (href === "/volunteer") {
    return pathname === "/volunteer" || pathname.startsWith("/volunteer/tasks/");
  }
  return pathname === href || (href === "/volunteer/profile" && pathname === "/volunteer/settings");
}

export function VolunteerNavigation() {
  const pathname = usePathname();

  return (
    <nav className={styles.navigation} aria-label="Điều hướng tình nguyện viên">
      {VOLUNTEER_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = isVolunteerRouteActive(pathname, item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
          >
            <Icon size={17} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function VolunteerBottomNav() {
  const pathname = usePathname();
  if (pathname === "/volunteer/login") return null;

  const items: LiquidGlassNavItem[] = VOLUNTEER_NAV_ITEMS.map((item) => ({
    label: item.shortLabel,
    href: item.href,
    icon: item.icon,
    active: isVolunteerRouteActive(pathname, item.href),
  }));

  return (
    <LiquidGlassDock
      items={items}
      ariaLabel="Điều hướng di động tình nguyện viên"
      layoutId="volunteer-liquid-glass-pill"
    />
  );
}
