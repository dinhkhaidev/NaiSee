"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import portal from "@/app/home.module.css";
import styles from "./admin.module.css";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Inbox,
  Map,
  Settings,
  Shield,
  Search,
  Bell,
  ChevronDown,
  Menu,
  X,
  User,
  LogOut,
  Users,
  ChevronLeft,
  ChevronRight,
  Clock,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { ALL_DONG_NAI, dongNaiLocalities, getDongNaiLocality } from "@/lib/dong-nai-localities";
import { OfficerAreaProvider, useOfficerContext } from "./OfficerArea";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { LiquidGlassDock } from "@/components/ui/LiquidGlassDock";

function AdminShell({
  locality,
  onChangeLocality,
  children,
}: {
  locality: string;
  onChangeLocality: (value: string) => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, role, logout, textSize, setTextSize } = useAuth();
  const { incidents, wards } = useOfficerContext();

  const nextTextSize = textSize === "normal" ? "large" : textSize === "large" ? "small" : "normal";
  const textSizeLabel = textSize === "small" ? "A-" : textSize === "large" ? "A+" : "A";
  const textSizeTitle =
    textSize === "small"
      ? "Cỡ chữ nhỏ (nhấn để về mặc định)"
      : textSize === "large"
        ? "Cỡ chữ lớn (nhấn để thu nhỏ)"
        : "Cỡ chữ mặc định (nhấn để phóng to)";

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentTime, setCurrentTime] = useState("");

  const handleAdminLogout = () => {
    setAccountMenuOpen(false);
    setSidebarOpen(false);
    logout();
    router.push("/auth");
  };

  const list = incidents ?? [];
  const counts = {
    newIncidents: list.filter((i) => i.status === "new" && i.stage !== "not_accepted").length,
  };

  const localityOptions =
    wards.length > 0
      ? wards.map((w) => ({ id: w.publicId, label: w.name }))
      : dongNaiLocalities.map((loc) => ({ id: loc.id, label: loc.label }));

  const matchedWard = wards.find(
    (w) => w.publicId === locality || w.code === locality || w.name === locality,
  );
  const selectedLocalityValue =
    locality === ALL_DONG_NAI ? ALL_DONG_NAI : matchedWard?.publicId ?? locality;

  const localityLabel =
    locality === ALL_DONG_NAI
      ? "Toàn tỉnh Đồng Nai"
      : matchedWard?.name ??
        localityOptions.find((o) => o.id === locality)?.label ??
        getDongNaiLocality(locality)?.label ??
        "Toàn tỉnh Đồng Nai";

  useEffect(() => {
    const savedCollapsed = localStorage.getItem("cp_admin_sidebar_collapsed") === "true";
    setIsCollapsed(savedCollapsed);

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setIsCollapsed((prev) => {
          const next = !prev;
          localStorage.setItem("cp_admin_sidebar_collapsed", String(next));
          return next;
        });
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    const updateClock = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
    };
    updateClock();
    const clockInterval = setInterval(updateClock, 1000);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      clearInterval(clockInterval);
    };
  }, []);

  const toggleSidebarCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("cp_admin_sidebar_collapsed", String(next));
      return next;
    });
  };

  const navItems = [
    {
      title: "Tổng quan công việc",
      href: "/admin",
      icon: LayoutDashboard,
    },
    {
      title: "Trung tâm xử lý hồ sơ",
      href: "/admin/reports",
      icon: Inbox,
    },
    {
      title: "Bản đồ",
      href: "/admin/map",
      icon: Map,
    },
    {
      title: "Tình nguyện viên",
      href: "/admin/volunteers",
      icon: Users,
    },
    {
      title: "Quản trị & Báo cáo",
      href: "/admin/management",
      icon: Shield,
    },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    router.push(`/admin/reports?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <div className={`${portal.home} flex min-h-screen flex-col font-sans lg:flex-row`} data-large={textSize === "large"}>
      {/* Mobile Top Header */}
      <header className={`${styles.masthead} lg:hidden sticky top-0 z-50 px-3 py-2.5 flex items-center justify-between`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-xl bg-[var(--tint)] border border-[var(--line)] text-[var(--blue)] cursor-pointer shrink-0"
            aria-label="Mở menu điều phối"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <Image src="/dong-nai-mark.webp" alt="Biểu trưng NaiSee" width={34} height={34} unoptimized className="rounded-full object-cover shrink-0" />
          <div className="flex flex-col min-w-0">
            <span className="font-bold text-sm tracking-tight text-[var(--blue)] truncate">
              NaiSee · Cán bộ
            </span>
            <span className="text-[11px] text-[var(--muted)] truncate">{localityLabel}</span>
          </div>
        </div>

        <div className="relative flex items-center gap-1.5 shrink-0">
          <AnimatedThemeToggler
            className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--tint)] hover:text-[var(--blue)] transition-colors cursor-pointer"
            aria-label="Đổi giao diện sáng tối"
          />
          <button
            type="button"
            onClick={() => setAccountMenuOpen((prev) => !prev)}
            aria-expanded={accountMenuOpen}
            aria-label="Tài khoản cán bộ"
            className="flex items-center gap-1 h-9 px-2.5 rounded-xl bg-[var(--tint)] border border-[var(--line)] text-[var(--blue)] font-semibold text-xs cursor-pointer"
          >
            <User className="w-4 h-4" aria-hidden="true" />
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${accountMenuOpen ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>

          {accountMenuOpen && (
            <div className="absolute right-0 top-[calc(100%+8px)] w-52 p-1.5 rounded-2xl bg-[var(--surface)] border border-[var(--line)] shadow-xl z-50 space-y-1">
              <div className="px-3 py-2 border-b border-[var(--line)]">
                <p className="text-xs font-bold text-[var(--text)] truncate">{user.name}</p>
                <p className="text-[11px] text-[var(--muted)] truncate">
                  {role === "admin" ? "Chủ tịch UBND Phường" : "Cán bộ Đô thị"}
                </p>
              </div>
              <Link
                href="/admin/management?tab=settings"
                onClick={() => setAccountMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[var(--text)] hover:bg-[var(--tint)] hover:text-[var(--blue)]"
              >
                <Settings className="w-4 h-4" />
                <span>Cài đặt &amp; Quản trị</span>
              </Link>
              <button
                type="button"
                onClick={handleAdminLogout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* MOBILE DRAWER BACKDROP */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-black/45 backdrop-blur-sm transition-opacity"
        />
      )}

      {/* LEFT SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-[var(--surface)] border-r border-[var(--line)] rounded-r-2xl lg:rounded-none shadow-2xl lg:shadow-none flex flex-col transition-all duration-300 ease-in-out lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 ${
          sidebarOpen ? "translate-x-0 w-[280px]" : "-translate-x-full lg:translate-x-0"
        } ${isCollapsed ? "lg:w-20" : "lg:w-64"}`}
      >
        <button
          type="button"
          onClick={toggleSidebarCollapse}
          title={isCollapsed ? "Mở rộng thanh điều hướng (Ctrl+B)" : "Thu gọn thanh điều hướng (Ctrl+B)"}
          className="hidden lg:flex absolute -right-3.5 top-6 z-50 w-7 h-7 rounded-full bg-[var(--surface)] border border-[var(--line)] text-[var(--blue)] shadow-sm items-center justify-center hover:bg-[var(--tint)] transition-colors cursor-pointer"
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        <div className={`px-4 py-3.5 border-b border-[var(--line)] flex items-center justify-between ${isCollapsed ? "lg:justify-center" : ""}`}>
          <Link href="/admin" className="flex items-center gap-3">
            <Image
              src="/dong-nai-mark.webp"
              alt="Biểu trưng NaiSee"
              width={40}
              height={40}
              unoptimized
              className="shrink-0 rounded-full object-cover"
            />
            <div className={`min-w-0 ${isCollapsed ? "lg:hidden" : ""}`}>
              <p className="text-base font-bold text-[var(--blue)] leading-tight">NaiSee</p>
              <p className="text-xs text-[var(--muted)]">Khu vực cán bộ</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-[var(--muted)] hover:text-[var(--text)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isCollapsed && (
          <div className={styles.ward}>
            <label htmlFor="admin-sidebar-ward">Địa bàn quản lý</label>
            <select
              id="admin-sidebar-ward"
              aria-label="Chọn xã, phường hoặc toàn tỉnh Đồng Nai"
              value={selectedLocalityValue}
              onChange={(e) => onChangeLocality(e.target.value)}
            >
              <option value={ALL_DONG_NAI}>
                Toàn tỉnh Đồng Nai ({localityOptions.length})
              </option>
              {localityOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <nav aria-label="Phân hệ cán bộ" className={`${styles.sidebarNav} flex-1 overflow-y-auto px-3 py-3 space-y-1 text-sm`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);

            return (
              <Link
                key={item.title}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                onClick={() => setSidebarOpen(false)}
                title={isCollapsed ? item.title : undefined}
                className={`relative flex items-center justify-between px-3 py-2.5 ${
                  isCollapsed ? "lg:justify-center lg:px-2" : ""
                } rounded-xl font-medium transition-colors group ${
                  isActive
                    ? "bg-[var(--tint)] text-[var(--blue)] font-semibold"
                    : "text-[var(--text)] hover:bg-[var(--tint)] hover:text-[var(--blue)]"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-[var(--blue)]" : "text-[var(--muted)]"}`} />
                  <span className={`truncate ${isCollapsed ? "lg:hidden" : ""}`}>{item.title}</span>
                </div>

                {isCollapsed && (
                  <div className="hidden lg:group-hover:flex absolute left-full ml-3 px-3 py-1.5 bg-[var(--text)] text-[var(--surface)] text-xs font-semibold rounded-md shadow-md pointer-events-none z-50 whitespace-nowrap items-center gap-2">
                    <span>{item.title}</span>
                  </div>
                )}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* MAIN CRM WORKSPACE */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="hidden lg:flex sticky top-0 z-40 bg-[var(--surface)] border-b border-[var(--line)] px-6 py-2.5 items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-[var(--muted)] shrink-0">Khu vực cán bộ</span>
            <span className="text-[var(--muted)]">/</span>
            <span className="font-semibold text-[var(--blue)] truncate">{localityLabel}</span>
          </div>

          <form onSubmit={handleSearchSubmit} className="relative w-80 max-w-sm">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm nhanh mã HT-..., địa chỉ, từ khóa..."
              className="w-full pl-9 pr-4 py-1.5 rounded-md bg-[var(--page)] border border-[var(--line)] focus:outline-none focus:border-[var(--blue)] text-sm text-[var(--text)]"
            />
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-2.5 top-2" />
          </form>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[var(--tint)] border border-[var(--line)] text-xs font-semibold text-[var(--blue)] tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              <span>{currentTime || "12:00:00"}</span>
            </div>

            <button
              type="button"
              onClick={() => setTextSize(nextTextSize)}
              aria-label={textSizeTitle}
              aria-pressed={textSize !== "normal"}
              title={textSizeTitle}
              className="h-9 min-w-9 px-2.5 rounded-md bg-[var(--surface)] border border-[var(--line)] text-xs font-bold text-[var(--text)] hover:bg-[var(--tint)] hover:text-[var(--blue)] transition-colors cursor-pointer"
            >
              {textSizeLabel}
            </button>

            <AnimatedThemeToggler
              className="h-9 w-9 rounded-md bg-[var(--surface)] border border-[var(--line)] flex items-center justify-center text-[var(--text)] hover:bg-[var(--tint)] hover:text-[var(--blue)] transition-colors cursor-pointer"
              aria-label="Đổi giao diện sáng tối"
            />

            <Link
              href="/admin/reports"
              className="relative p-2 rounded-md bg-[var(--surface)] border border-[var(--line)] text-[var(--text)] hover:bg-[var(--tint)] hover:text-[var(--blue)] transition-colors"
              title="Phản ánh mới"
              aria-label="Phản ánh mới"
            >
              <Bell className="w-4 h-4" />
              {counts.newIncidents > 0 && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-600" />}
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                aria-expanded={accountMenuOpen}
                aria-label="Tài khoản cán bộ"
                className="flex items-center gap-1.5 h-9 px-2.5 rounded-md bg-[var(--surface)] border border-[var(--line)] text-xs font-semibold text-[var(--text)] hover:bg-[var(--tint)] hover:text-[var(--blue)] transition-colors cursor-pointer"
              >
                <User className="w-4 h-4 text-[var(--blue)]" aria-hidden="true" />
                <span className="max-w-[120px] truncate">{user.name}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${accountMenuOpen ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>

              {accountMenuOpen && (
                <div className="absolute right-0 top-[calc(100%+8px)] w-52 p-1.5 rounded-xl bg-[var(--surface)] border border-[var(--line)] shadow-xl z-50 space-y-1">
                  <Link
                    href="/admin/management?tab=settings"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[var(--text)] hover:bg-[var(--tint)] hover:text-[var(--blue)]"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Cài đặt &amp; Quản trị</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleAdminLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-2.5 py-3 sm:p-5 lg:p-6 pb-24 lg:pb-6 overflow-y-auto bg-[var(--page)]">
          <div className="w-full mx-auto">{children}</div>
        </main>

        <LiquidGlassDock
          ariaLabel="Điều hướng di động cán bộ"
          layoutId="admin-liquid-glass-pill"
          items={[
            { label: "Tổng quan", href: "/admin", icon: LayoutDashboard, active: pathname === "/admin" },
            { label: "Hồ sơ", href: "/admin/reports", icon: Inbox, active: pathname.startsWith("/admin/reports") },
            { label: "Bản đồ", href: "/admin/map", icon: Map, active: pathname.startsWith("/admin/map") },
            { label: "TNV", href: "/admin/volunteers", icon: Users, active: pathname.startsWith("/admin/volunteers") },
            { label: "Quản trị", href: "/admin/management", icon: Shield, active: pathname.startsWith("/admin/management") },
          ]}
        />
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { role, isOfficerAuthenticated, isAuthReady } = useAuth();
  const [locality, setLocality] = useState(ALL_DONG_NAI);

  const isAuthorized = isOfficerAuthenticated && (role === "officer" || role === "admin");

  useEffect(() => {
    const storedLocality = localStorage.getItem("naisee_officer_locality");
    if (storedLocality) setLocality(storedLocality);
  }, []);

  useEffect(() => {
    if (!isAuthReady) return;
    if (!isAuthorized) {
      router.replace(`/auth?redirect=${encodeURIComponent(pathname || "/admin")}`);
    }
  }, [isAuthReady, isAuthorized, pathname, router]);

  function changeLocality(value: string) {
    setLocality(value);
    localStorage.setItem("naisee_officer_locality", value);
    if (!pathname.startsWith("/admin/reports")) return;
    const params = new URLSearchParams(window.location.search);
    for (const key of ["page", "neighborhood", "id", "ids", "focus"]) params.delete(key);
    const target = "/admin/reports" + (params.size ? "?" + params : "");
    if (pathname === "/admin/reports") window.history.replaceState(null, "", target);
    else router.replace(target);
  }

  if (!isAuthReady || !isAuthorized) {
    return (
      <div className="min-h-screen bg-[#F6FCFE] dark:bg-[#020824] text-[#03045E] dark:text-[#CAF0F8] flex flex-col items-center justify-center p-6 font-sans">
        <div className="p-8 rounded-3xl bg-white dark:bg-[#041646] border border-[#0077B6]/20 shadow-xl max-w-sm w-full text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#CAF0F8] dark:bg-[#023E8A] text-[#0077B6] dark:text-[#48CAE4] mx-auto flex items-center justify-center">
            <Shield className="w-6 h-6 animate-pulse" />
          </div>
          <h2 className="text-base font-bold">Yêu cầu xác thực Cán bộ UBND</h2>
          <p className="text-xs text-[#23537A] dark:text-[#90E0EF]">
            Đang chuyển hướng tới cổng đăng nhập hệ thống Civic CRM Tỉnh Đồng Nai...
          </p>
        </div>
      </div>
    );
  }

  return (
    <OfficerAreaProvider
      enabled={isAuthReady && isAuthorized}
      locality={locality}
      onChangeLocality={changeLocality}
    >
      <AdminShell locality={locality} onChangeLocality={changeLocality}>
        {children}
      </AdminShell>
    </OfficerAreaProvider>
  );
}
