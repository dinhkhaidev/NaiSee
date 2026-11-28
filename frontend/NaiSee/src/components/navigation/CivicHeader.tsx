"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera, ChevronDown, LogOut, Menu, User, X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import styles from "@/app/home.module.css";

const navLinks = [
  { href: "/", label: "Trang chủ", match: (p: string) => p === "/" },
  { href: "/reports", label: "Phản ánh", match: (p: string) => /^\/reports(?:\/|$)/.test(p) },
  { href: "/nearby-reports", label: "Bản đồ", match: (p: string) => p === "/nearby-reports" },
  { href: "/my-reports", label: "Phản ánh của tôi", match: (p: string) => p.startsWith("/my-reports") },
  { href: "/tra-cuu", label: "Tra cứu", match: (p: string) => p === "/tra-cuu" },
  { href: "/huong-dan", label: "Hướng dẫn", match: (p: string) => p === "/huong-dan" },
] as const;

export function hasCivicHeader(pathname: string) {
  return !/^\/(admin|volunteer|officer)(\/|$)/.test(pathname);
}

export function CivicHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const {
    textSize,
    setTextSize,
    role,
    user,
    isAuthenticated,
    logout,
  } = useAuth();

  useEffect(() => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!hasCivicHeader(pathname)) return null;

  const nextTextSize =
    textSize === "normal" ? "large" : textSize === "large" ? "small" : "normal";
  const textSizeLabel =
    textSize === "small" ? "A-" : textSize === "large" ? "A+" : "A";
  const textSizeTitle =
    textSize === "small"
      ? "Cỡ chữ nhỏ (nhấn để về mặc định)"
      : textSize === "large"
        ? "Cỡ chữ lớn (nhấn để thu nhỏ)"
        : "Cỡ chữ mặc định (nhấn để phóng to)";

  const profileHref = !isAuthenticated
    ? "/auth"
    : role === "officer" || role === "admin"
      ? "/admin"
      : role === "volunteer"
        ? "/volunteer"
        : "/citizen/profile";

  const portalLabel =
    role === "officer" || role === "admin" || role === "volunteer"
      ? "Mở cổng tác nghiệp"
      : user.name || "Hồ sơ cá nhân";

  return (
    <header className={`${styles.theme} ${styles.header}`}>
      <div className={styles.bar}>
        <Link className={styles.brand} href="/">
          <Image src="/dong-nai-mark.webp" alt="Biểu trưng NaiSee Đồng Nai" width={42} height={42} unoptimized />
          <span><strong>NaiSee</strong><small>Phản ánh hiện trường</small></span>
        </Link>

        {/* Desktop Nav */}
        <nav className={styles.nav} aria-label="Điều hướng chính">
          {navLinks.map((item) => (
            <Link key={item.href} href={item.href} aria-current={item.match(pathname) ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className={styles.headerActions}>
          <AnimatedThemeToggler
            className={styles.headerControl}
            aria-label="Đổi giao diện sáng tối"
          />
          <button
            type="button"
            className={styles.headerControl}
            aria-label={textSizeTitle}
            aria-pressed={textSize !== "normal"}
            title={textSizeTitle}
            onClick={() => setTextSize(nextTextSize)}
          >
            {textSizeLabel}
          </button>
          <Link href="/report/new" className={styles.primary}>
            <Camera size={17} aria-hidden="true" /> Gửi phản ánh
          </Link>
          {isAuthenticated ? (
            <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className={styles.headerControl}
                style={{ gap: "6px" }}
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                aria-label={`Tài khoản đã đăng nhập — ${portalLabel}`}
                title={portalLabel}
              >
                <User size={18} aria-hidden="true" />
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  className={`transition-transform ${accountMenuOpen ? "rotate-180" : ""}`}
                />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  aria-label="Menu tài khoản"
                  className="absolute right-0 mt-2 w-56 rounded-xl border border-[var(--line)] bg-[var(--surface)] shadow-xl p-1.5 z-[600]"
                >
                  <div className="px-3 py-2 border-b border-[var(--line)] mb-1">
                    <p className="text-sm font-bold text-[var(--text)] truncate">{user.name}</p>
                    <p className="text-xs text-[var(--muted)] truncate">{user.phone || portalLabel}</p>
                  </div>

                  <Link
                    href={profileHref}
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm font-semibold text-[var(--text)] hover:bg-[var(--tint)] hover:text-[var(--blue)] transition-colors"
                  >
                    <User size={16} aria-hidden="true" />
                    <span>Tài khoản</span>
                  </Link>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      logout();
                      router.push("/auth");
                    }}
                    className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                  >
                    <LogOut size={16} aria-hidden="true" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/auth" className={styles.secondary}>Đăng nhập</Link>
          )}
        </div>

        {/* Mobile Compact Actions: Đổi sáng/tối + Cỡ chữ (A) + nút 3 gạch (☰) */}
        <div className={styles.mobileActions}>
          <AnimatedThemeToggler
            className={styles.mobileIconBtn}
            aria-label="Đổi giao diện sáng tối"
          />
          <button
            type="button"
            className={styles.mobileIconBtn}
            aria-label={textSizeTitle}
            aria-pressed={textSize !== "normal"}
            onClick={() => setTextSize(nextTextSize)}
          >
            {textSizeLabel}
          </button>
          <button
            type="button"
            className={styles.mobileIconBtn}
            aria-label={mobileMenuOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className={styles.mobileDrawer} role="dialog" aria-label="Menu điều hướng di động">
          <nav className={styles.mobileDrawerNav} aria-label="Liên kết trang">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.match(pathname) ? "page" : undefined}
                onClick={() => setMobileMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            {isAuthenticated ? (
              <>
                <Link
                  href={profileHref}
                  aria-label={portalLabel}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <User size={16} aria-hidden="true" style={{ display: "inline", marginRight: "6px" }} />
                  Tài khoản
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                    router.push("/auth");
                  }}
                  className="flex items-center w-full text-left px-3 py-2.5 rounded-md font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                >
                  <LogOut size={16} aria-hidden="true" style={{ display: "inline", marginRight: "6px" }} />
                  Đăng xuất
                </button>
              </>
            ) : (
              <Link
                href="/auth"
                aria-current={pathname === "/auth" ? "page" : undefined}
                onClick={() => setMobileMenuOpen(false)}
              >
                Đăng nhập OTP
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
