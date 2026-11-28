"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import {
  ChevronDown,
  ClipboardCheck,
  History,
  Home,
  LogOut,
  Menu,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { VolunteerBottomNav, VolunteerNavigation } from "@/components/navigation/VolunteerBottomNav";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import portal from "@/app/home.module.css";
import styles from "./volunteer.module.css";

export default function VolunteerProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { isVolunteerAuthenticated, role, user, isAuthReady, textSize, setTextSize, logout } = useAuth();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const nextTextSize = textSize === "normal" ? "large" : textSize === "large" ? "small" : "normal";
  const textSizeLabel = textSize === "small" ? "A-" : textSize === "large" ? "A+" : "A";
  const textSizeTitle =
    textSize === "small"
      ? "Cỡ chữ nhỏ (nhấn để về mặc định)"
      : textSize === "large"
        ? "Cỡ chữ lớn (nhấn để thu nhỏ)"
        : "Cỡ chữ mặc định (nhấn để phóng to)";

  const isAuthorized =
    isVolunteerAuthenticated &&
    (role === "volunteer" || role === "officer" || role === "admin");

  useEffect(() => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAccountMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    if (!isAuthReady) return;
    if (!isAuthorized) {
      router.replace(`/auth?redirect=${encodeURIComponent(pathname || "/volunteer")}`);
    }
  }, [isAuthReady, isAuthorized, pathname, router]);

  const handleLogout = () => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    logout();
    router.push("/auth");
  };

  if (!isAuthReady || !isAuthorized) {
    const authRedirectHref = `/auth?redirect=${encodeURIComponent(pathname || "/volunteer")}`;
    return (
      <div
        className={`${portal.home} min-h-screen flex items-center justify-center p-4 sm:p-6`}
        data-large={textSize === "large"}
      >
        <div className={`${portal.localPanel} max-w-md w-full p-6 sm:p-8 space-y-5`}>
          <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
            <Image
              src="/dong-nai-mark.webp"
              alt="Biểu trưng NaiSee"
              width={42}
              height={42}
              className="rounded-full object-cover shrink-0"
              unoptimized
            />
            <div className="min-w-0">
              <strong
                className="block text-lg font-bold text-[var(--blue)] leading-tight"
                style={{
                  fontFamily:
                    "var(--font-civic-heading), var(--font-civic-nav), system-ui, sans-serif",
                }}
              >
                NaiSee · Tỉnh Đồng Nai
              </strong>
              <span className="block text-xs text-[var(--muted)]">
                Khu vực Tình nguyện viên hiện trường
              </span>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <span className="w-11 h-11 rounded-xl bg-[var(--tint)] border border-[var(--line)] text-[var(--blue)] flex items-center justify-center shrink-0">
              {!isAuthReady ? (
                <span
                  className="inline-block w-5 h-5 rounded-full border-2 border-[var(--line)] border-t-[var(--blue)] animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              )}
            </span>
            <div className="space-y-1 min-w-0">
              <h2
                className="!border-0 !p-0 !m-0 text-base sm:text-lg font-semibold text-[var(--text)]"
                style={{
                  fontFamily:
                    "var(--font-civic-heading), var(--font-civic-nav), system-ui, sans-serif",
                }}
              >
                {!isAuthReady
                  ? "Đang kiểm tra phiên làm việc…"
                  : "Yêu cầu xác thực Tình nguyện viên"}
              </h2>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                {!isAuthReady
                  ? "Đang tải dữ liệu khu vực tác nghiệp Đồng Nai, vui lòng chờ trong giây lát."
                  : "Đang chuyển hướng tới cổng đăng nhập lực lượng Thanh niên Tình nguyện…"}
              </p>
            </div>
          </div>

          {isAuthReady && (
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <Link href={authRedirectHref} className={portal.primary}>
                Đến cổng đăng nhập
              </Link>
              <Link href="/" className={portal.secondary}>
                Về trang chủ
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`${portal.home} ${styles.workspace}`} data-large={textSize === "large"}>
      <header className={styles.masthead}>
        <div className={styles.bar}>
          <Link href="/volunteer" className={styles.brand}>
            <Image src="/dong-nai-mark.webp" alt="Biểu trưng NaiSee" width={42} height={42} unoptimized />
            <span>
              <strong>NaiSee</strong>
              <small>Khu vực tình nguyện viên</small>
            </span>
          </Link>

          {/* Desktop Actions */}
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.control}
              aria-label={textSizeTitle}
              aria-pressed={textSize !== "normal"}
              title={textSizeTitle}
              onClick={() => setTextSize(nextTextSize)}
            >
              {textSizeLabel}
            </button>
            <AnimatedThemeToggler className={styles.control} aria-label="Đổi giao diện sáng tối" />

            {/* Account Icon Dropdown (Trang công dân + Đăng xuất) */}
            <div className={styles.accountWrap} ref={accountMenuRef}>
              <button
                type="button"
                className={styles.accountBtn}
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                aria-label="Menu tài khoản tình nguyện viên"
              >
                <span className={styles.accountAvatar}>
                  <User size={16} aria-hidden="true" />
                </span>
                <span className={styles.accountName}>{user?.name || "Tình nguyện viên"}</span>
                <ChevronDown size={15} className={accountMenuOpen ? "rotate-180 transition-transform" : "transition-transform"} aria-hidden="true" />
              </button>

              {accountMenuOpen && (
                <div className={styles.accountDropdown} role="menu">
                  <Link href="/" role="menuitem" onClick={() => setAccountMenuOpen(false)}>
                    <Home size={16} aria-hidden="true" />
                    <span>Trang công dân</span>
                  </Link>
                  <Link href="/volunteer/profile" role="menuitem" onClick={() => setAccountMenuOpen(false)}>
                    <User size={16} aria-hidden="true" />
                    <span>Hồ sơ &amp; Cài đặt</span>
                  </Link>
                  <div className={styles.dropdownDivider} />
                  <button type="button" role="menuitem" className={styles.logoutItem} onClick={handleLogout}>
                    <LogOut size={16} aria-hidden="true" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Mobile: Chỉ có nút 3 gạch */}
          <button
            type="button"
            className={styles.mobileHamburger}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? "Đóng menu tình nguyện viên" : "Mở menu tình nguyện viên"}
          >
            {mobileMenuOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
          </button>
        </div>

        <VolunteerNavigation />

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className={styles.mobileDrawer} role="dialog" aria-label="Menu điều hướng tình nguyện viên">
            <nav className={styles.mobileDrawerLinks}>
              <Link href="/volunteer" onClick={() => setMobileMenuOpen(false)}>
                <ClipboardCheck size={17} aria-hidden="true" /> Nhiệm vụ
              </Link>
              <Link href="/volunteer/history" onClick={() => setMobileMenuOpen(false)}>
                <History size={17} aria-hidden="true" /> Lịch sử xác minh
              </Link>
              <Link href="/volunteer/profile" onClick={() => setMobileMenuOpen(false)}>
                <User size={17} aria-hidden="true" /> Cá nhân &amp; Cài đặt
              </Link>
              <Link href="/" onClick={() => setMobileMenuOpen(false)}>
                <Home size={17} aria-hidden="true" /> Trang công dân
              </Link>
            </nav>

            <div className={styles.mobileDrawerFooter}>
              <div className={styles.mobileDrawerControls}>
                <button
                  type="button"
                  className={styles.control}
                  onClick={() => setTextSize(nextTextSize)}
                  aria-label={textSizeTitle}
                >
                  Cỡ chữ: {textSizeLabel}
                </button>
                <AnimatedThemeToggler className={styles.control} aria-label="Đổi giao diện sáng tối" />
              </div>
              <button type="button" className={styles.mobileLogoutBtn} onClick={handleLogout}>
                <LogOut size={16} aria-hidden="true" /> Đăng xuất
              </button>
            </div>
          </div>
        )}
      </header>

      <div className="pb-24 lg:pb-0">{children}</div>

      <VolunteerBottomNav />
    </div>
  );
}
