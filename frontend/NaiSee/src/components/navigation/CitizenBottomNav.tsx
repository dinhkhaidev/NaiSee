"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Home, FileText, PlusCircle, MapPin, User } from "lucide-react";
import { LiquidGlassDock, type LiquidGlassNavItem } from "@/components/ui/LiquidGlassDock";
import { useAuth } from "@/lib/auth-context";

export function CitizenBottomNav() {
  const pathname = usePathname();
  const { isAuthenticated, role } = useAuth();

  if (pathname.startsWith("/admin") || pathname.startsWith("/volunteer") || pathname.startsWith("/officer")) {
    return null;
  }

  const accountHref = !isAuthenticated
    ? "/auth"
    : role === "officer" || role === "admin"
      ? "/admin"
      : role === "volunteer"
        ? "/volunteer"
        : "/citizen/profile";

  const items: LiquidGlassNavItem[] = [
    {
      label: "Trang Chủ",
      href: "/",
      icon: Home,
      active: pathname === "/",
    },
    {
      label: "Phản Ánh",
      href: "/reports",
      icon: FileText,
      active: pathname.startsWith("/reports") || pathname.startsWith("/my-reports"),
    },
    {
      label: "Gửi Phản Ánh",
      href: "/report/new",
      icon: PlusCircle,
      active: pathname.startsWith("/report/new") || pathname.startsWith("/report/success"),
      accent: true,
      ariaLabel: "Gửi phản ánh",
    },
    {
      label: "Bản Đồ",
      href: "/nearby-reports",
      icon: MapPin,
      active: pathname === "/nearby-reports",
    },
    {
      label: isAuthenticated ? "Hồ Sơ" : "Tài Khoản",
      href: accountHref,
      icon: User,
      active: pathname === "/auth" || pathname.startsWith("/citizen"),
    },
  ];

  return (
    <LiquidGlassDock
      items={items}
      ariaLabel="Điều hướng di động"
      layoutId="citizen-liquid-glass-pill"
    />
  );
}
