"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  User,
  Phone,
  MapPin,
  ShieldCheck,
  ArrowLeft,
  Bell,
  FileText,
  Sliders,
  Moon,
  Sun,
  Laptop,
  Eye,
  Type,
  Check,
  Sparkles,
  Pencil,
  X,
} from "lucide-react";
import { useAuth, type TextSizeLevel } from "@/lib/auth-context";
import { issuesService } from "@/services/issues.service";
import { CitizenBottomNav } from "@/components/navigation/CitizenBottomNav";
import { useTheme } from "next-themes";
import styles from "@/app/home.module.css";

export default function CitizenProfilePage() {
  const { user, setUser, textSize, setTextSize, isLargeTextMode, isAuthenticated } = useAuth();
  const { theme, setTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<"profile" | "settings">("profile");
  const [highContrast, setHighContrast] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const [smsUpdates, setSmsUpdates] = useState(true);
  const [zaloAlerts, setZaloAlerts] = useState(true);
  const [nearbyAlerts, setNearbyAlerts] = useState(true);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [myReportsCount, setMyReportsCount] = useState(0);
  const [resolvedCount, setResolvedCount] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(user.name);
  const [editPhone, setEditPhone] = useState(user.phone);
  const [editNeighborhood, setEditNeighborhood] = useState(user.neighborhood || "Phường Trấn Biên");

  useEffect(() => {
    const savedProfile = localStorage.getItem("cp_citizen_profile_override");
    if (savedProfile) {
      try {
        const parsed = JSON.parse(savedProfile) as Partial<typeof user>;
        setUser({
          ...user,
          name: parsed.name || user.name,
          phone: parsed.phone || user.phone,
          neighborhood: parsed.neighborhood || user.neighborhood,
        });
      } catch {
        // Ignore malformed local override
      }
    }
  }, []);

  useEffect(() => {
    if (!isEditing) {
      setEditName(user.name);
      setEditPhone(user.phone);
      setEditNeighborhood(user.neighborhood || "Phường Trấn Biên");
    }
  }, [user, isEditing]);

  useEffect(() => {
    const savedContrast = localStorage.getItem("cp_high_contrast") === "true";
    setHighContrast(savedContrast);
    document.documentElement.classList.toggle("high-contrast-mode", savedContrast);

    const savedMotion = localStorage.getItem("cp_reduced_motion") === "true";
    setReducedMotion(savedMotion);

    const savedSms = localStorage.getItem("cp_pref_sms");
    if (savedSms !== null) setSmsUpdates(savedSms === "true");

    const savedZalo = localStorage.getItem("cp_pref_zalo");
    if (savedZalo !== null) setZaloAlerts(savedZalo === "true");

    const savedNearby = localStorage.getItem("cp_pref_nearby");
    if (savedNearby !== null) setNearbyAlerts(savedNearby === "true");
  }, []);

  useEffect(() => {
    let active = true;
    async function loadMineStats() {
      if (!isAuthenticated) {
        setMyReportsCount(0);
        setResolvedCount(0);
        return;
      }
      const res = await issuesService.getMine({ page: 1, limit: 100 });
      if (active && res.success) {
        setMyReportsCount(res.data.length);
        setResolvedCount(res.data.filter((item) => item.status === "RESOLVED").length);
      }
    }
    void loadMineStats();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const showToast = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(null), 2500);
  };

  const handleSizeChange = (next: TextSizeLevel) => {
    setTextSize(next);
    const label = next === "small" ? "Nhỏ (A-)" : next === "large" ? "Lớn (A+)" : "Mặc định (A)";
    showToast(`Đã đổi cỡ chữ sang ${label}`);
  };

  const handleToggleContrast = () => {
    const next = !highContrast;
    setHighContrast(next);
    localStorage.setItem("cp_high_contrast", String(next));
    document.documentElement.classList.toggle("high-contrast-mode", next);
    showToast(next ? "Đã bật chế độ tương phản cao" : "Đã tắt chế độ tương phản cao");
  };

  const handleToggleReducedMotion = () => {
    const next = !reducedMotion;
    setReducedMotion(next);
    localStorage.setItem("cp_reduced_motion", String(next));
    showToast(next ? "Đã bật chế độ giảm chuyển động" : "Đã tắt chế độ giảm chuyển động");
  };

  return (
    <div className={styles.home} data-large={isLargeTextMode}>
      <main id="main" className={`${styles.container} ${styles.explore}`} style={{ paddingBottom: "88px" }}>
        <Link href="/citizen" className={styles.more} style={{ marginBottom: "6px" }}>
          <ArrowLeft size={16} aria-hidden="true" /> Về Cổng Người Dân
        </Link>

        <header className={styles.myReportsHeader}>
          <div>
            <h1>Tài khoản & Cài đặt công dân</h1>
            <p>Quản lý thông tin cá nhân, tùy chọn hiển thị và thông báo tiến độ xử lý.</p>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              className={activeTab === "profile" ? styles.primary : styles.secondary}
              onClick={() => setActiveTab("profile")}
            >
              <User size={16} aria-hidden="true" /> Hồ sơ cá nhân
            </button>
            <button
              type="button"
              className={activeTab === "settings" ? styles.primary : styles.secondary}
              onClick={() => setActiveTab("settings")}
            >
              <Sliders size={16} aria-hidden="true" /> Cài đặt hiển thị
            </button>
          </div>
        </header>

        {saveToast && (
          <div
            role="status"
            className={styles.localPanel}
            style={{
              marginBottom: "16px",
              background: "var(--tint)",
              borderColor: "var(--blue)",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontWeight: 650,
              color: "var(--blue)",
            }}
          >
            <Check size={17} aria-hidden="true" />
            <span>{saveToast}</span>
          </div>
        )}

        {activeTab === "profile" ? (
          <div className={styles.summaryGrid} style={{ marginTop: 0 }}>
            {/* Personal Info Card */}
            <section className={styles.localPanel} aria-labelledby="profile-info-heading">
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <h2 id="profile-info-heading" className="!mb-0">Thông tin công dân</h2>
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--tint)] text-xs font-semibold text-[var(--blue)] hover:border-[var(--blue)] transition-colors cursor-pointer"
                  >
                    <Pencil size={13} aria-hidden="true" />
                    <span>Chỉnh sửa</span>
                  </button>
                )}
              </div>

              {isEditing ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmedName = editName.trim() || user.name;
                    const trimmedPhone = editPhone.trim() || user.phone;
                    const trimmedNeighborhood = editNeighborhood.trim() || "Phường Trấn Biên";
                    setUser({
                      ...user,
                      name: trimmedName,
                      phone: trimmedPhone,
                      neighborhood: trimmedNeighborhood,
                    });
                    localStorage.setItem(
                      "cp_citizen_profile_override",
                      JSON.stringify({
                        name: trimmedName,
                        phone: trimmedPhone,
                        neighborhood: trimmedNeighborhood,
                      })
                    );
                    setIsEditing(false);
                    setSaveToast("Đã cập nhật thông tin công dân");
                    setTimeout(() => setSaveToast(null), 2500);
                  }}
                  className="space-y-3 text-sm"
                >
                  <label className="grid gap-1">
                    <span className="text-xs font-semibold text-[var(--muted)]">Họ và tên</span>
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--text)] outline-none focus:border-[var(--blue)]"
                    />
                  </label>

                  <label className="grid gap-1">
                    <span className="text-xs font-semibold text-[var(--muted)]">Số điện thoại</span>
                    <input
                      type="tel"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="09xx xxx xxx"
                      className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--text)] outline-none focus:border-[var(--blue)]"
                    />
                  </label>

                  <label className="grid gap-1">
                    <span className="text-xs font-semibold text-[var(--muted)]">Địa bàn cư trú</span>
                    <input
                      type="text"
                      value={editNeighborhood}
                      onChange={(e) => setEditNeighborhood(e.target.value)}
                      placeholder="Ví dụ: Khu phố 1, Phường Trấn Biên"
                      className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--text)] outline-none focus:border-[var(--blue)]"
                    />
                  </label>

                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <button
                      type="submit"
                      className={styles.primary}
                      style={{ minHeight: "38px", padding: "6px 14px", fontSize: ".88em" }}
                    >
                      <Check size={15} aria-hidden="true" /> Lưu thay đổi
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className={styles.secondary}
                      style={{ minHeight: "38px", padding: "6px 14px", fontSize: ".88em" }}
                    >
                      <X size={15} aria-hidden="true" /> Hủy
                    </button>
                  </div>
                </form>
              ) : (
                <dl className={styles.detailFacts}>
                  <div>
                    <dt>Họ và tên:</dt>
                    <dd>{user.name}</dd>
                  </div>
                  <div>
                    <dt>Số điện thoại:</dt>
                    <dd style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      <Phone size={14} aria-hidden="true" /> {user.phone || "Chưa đăng nhập"}
                    </dd>
                  </div>
                  <div>
                    <dt>Địa bàn cư trú:</dt>
                    <dd style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      <MapPin size={14} aria-hidden="true" /> {user.neighborhood}, Đồng Nai
                    </dd>
                  </div>
                  <div>
                    <dt>Trạng thái định danh:</dt>
                    <dd style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: isAuthenticated ? "#0D9488" : "var(--muted)" }}>
                      <ShieldCheck size={15} aria-hidden="true" />
                      {isAuthenticated ? "Đã xác thực phiên công dân OTP" : "Khách (Chưa đăng nhập)"}
                    </dd>
                  </div>
                </dl>
              )}
            </section>

            {/* Activity & Quick Links Card */}
            <section className={styles.localPanel} aria-labelledby="profile-stats-heading">
              <h2 id="profile-stats-heading" style={{ marginBottom: "14px" }}>Hoạt động đóng góp</h2>
              <div className={styles.summaryGrid} style={{ marginTop: 0 }}>
                <div className={styles.kpiTile}>
                  <span className={styles.kpiIcon}><FileText size={18} aria-hidden="true" /></span>
                  <div>
                    <strong>{myReportsCount}</strong>
                    <span>Phản ánh đã gửi</span>
                  </div>
                </div>
                <div className={styles.kpiTile} data-tone="success">
                  <span className={styles.kpiIcon}><Sparkles size={18} aria-hidden="true" /></span>
                  <div>
                    <strong>{resolvedCount}</strong>
                    <span>Đã được xử lý</span>
                  </div>
                </div>
              </div>

              <div style={{ display: "grid", gap: "8px", marginTop: "16px" }}>
                <Link href="/my-reports" className={styles.secondary} style={{ justifyContent: "flex-start" }}>
                  <FileText size={16} aria-hidden="true" /> Xem tất cả phản ánh của tôi
                </Link>
                <Link href="/citizen/notifications" className={styles.secondary} style={{ justifyContent: "flex-start" }}>
                  <Bell size={16} aria-hidden="true" /> Hộp thư thông báo tiến độ
                </Link>
              </div>
            </section>
          </div>
        ) : (
          <div className={styles.summaryGrid} style={{ marginTop: 0 }}>
            {/* Theme & Accessibility */}
            <section className={styles.localPanel} aria-labelledby="settings-display-heading">
              <h2 id="settings-display-heading" style={{ marginBottom: "14px" }}>Giao diện & Trợ năng</h2>

              <div style={{ display: "grid", gap: "16px" }}>
                <div>
                  <strong style={{ display: "block", marginBottom: "8px", fontSize: ".95em" }}>Chế độ màu sắc</strong>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {[
                      { id: "light", label: "Sáng", icon: Sun },
                      { id: "dark", label: "Tối", icon: Moon },
                      { id: "system", label: "Theo hệ thống", icon: Laptop },
                    ].map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setTheme(id);
                          showToast(`Đã chuyển giao diện: ${label}`);
                        }}
                        className={theme === id ? styles.primary : styles.secondary}
                        style={{ minHeight: "40px", padding: "6px 14px", fontSize: ".88em" }}
                      >
                        <Icon size={15} aria-hidden="true" /> {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <strong style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "8px", fontSize: ".95em" }}>
                    <Type size={16} aria-hidden="true" /> Cỡ chữ hiển thị toàn trang
                  </strong>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {(
                      [
                        { id: "small", label: "A- (Nhỏ)" },
                        { id: "normal", label: "A (Mặc định)" },
                        { id: "large", label: "A+ (Lớn)" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSizeChange(opt.id)}
                        className={textSize === opt.id ? styles.primary : styles.secondary}
                        style={{ minHeight: "40px", padding: "6px 14px", fontSize: ".88em" }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className={styles.mapToggle} style={{ margin: 0, cursor: "pointer" }}>
                  <input type="checkbox" checked={highContrast} onChange={handleToggleContrast} />
                  <Eye size={16} aria-hidden="true" />
                  <span>Bật chế độ tương phản cao</span>
                </label>

                <label className={styles.mapToggle} style={{ margin: 0, cursor: "pointer" }}>
                  <input type="checkbox" checked={reducedMotion} onChange={handleToggleReducedMotion} />
                  <span>Giảm hiệu ứng chuyển động</span>
                </label>
              </div>
            </section>

            {/* Notification Preferences */}
            <section className={styles.localPanel} aria-labelledby="settings-notif-heading">
              <h2 id="settings-notif-heading" style={{ marginBottom: "14px" }}>Kênh nhận thông báo</h2>
              <div style={{ display: "grid", gap: "12px" }}>
                <label className={styles.mapToggle} style={{ margin: 0, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={smsUpdates}
                    onChange={() => {
                      const next = !smsUpdates;
                      setSmsUpdates(next);
                      localStorage.setItem("cp_pref_sms", String(next));
                      showToast(next ? "Đã bật thông báo SMS" : "Đã tắt thông báo SMS");
                    }}
                  />
                  <span>Nhận tin nhắn SMS khi thay đổi trạng thái hồ sơ</span>
                </label>

                <label className={styles.mapToggle} style={{ margin: 0, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={zaloAlerts}
                    onChange={() => {
                      const next = !zaloAlerts;
                      setZaloAlerts(next);
                      localStorage.setItem("cp_pref_zalo", String(next));
                      showToast(next ? "Đã bật thông báo Zalo OA" : "Đã tắt thông báo Zalo OA");
                    }}
                  />
                  <span>Nhận thông báo qua Zalo OA Đồng Nai</span>
                </label>

                <label className={styles.mapToggle} style={{ margin: 0, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={nearbyAlerts}
                    onChange={() => {
                      const next = !nearbyAlerts;
                      setNearbyAlerts(next);
                      localStorage.setItem("cp_pref_nearby", String(next));
                      showToast(next ? "Đã bật cảnh báo sự cố gần nhà" : "Đã tắt cảnh báo gần nhà");
                    }}
                  />
                  <span>Cảnh báo sự cố ngập úng, giao thông trong bán kính 500m</span>
                </label>
              </div>
            </section>
          </div>
        )}
      </main>
      <CitizenBottomNav />
    </div>
  );
}
