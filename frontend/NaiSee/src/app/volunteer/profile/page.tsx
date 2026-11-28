"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Phone,
  MapPin,
  ShieldCheck,
  Sliders,
  Compass,
  Volume2,
  Camera,
  Check,
  Award,
  Sun,
  Moon,
  Laptop,
  Type,
  ArrowRight,
  Pencil,
  X,
  LogOut,
} from "lucide-react";
import { useAuth, type TextSizeLevel } from "@/lib/auth-context";
import { masterDataService, type WardDto } from "@/services/master-data.service";
import { useTheme } from "next-themes";
import styles from "@/app/home.module.css";
import volStyles from "@/app/volunteer/volunteer.module.css";

export default function VolunteerProfilePage() {
  const router = useRouter();
  const { user, setUser, logout, textSize, setTextSize, isLargeTextMode } = useAuth();
  const { theme, setTheme } = useTheme();

  const [wards, setWards] = useState<WardDto[]>([]);
  const [activeTab, setActiveTab] = useState<"profile" | "settings">("profile");
  const [dutyStatus, setDutyStatus] = useState<"available" | "busy">("available");
  const [dispatchRadius, setDispatchRadius] = useState<number>(1000);
  const [soundAlerts, setSoundAlerts] = useState<boolean>(true);
  const [autoOpenCam, setAutoOpenCam] = useState<boolean>(true);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(user.name);
  const [editPhone, setEditPhone] = useState(user.phone);
  const [editNeighborhood, setEditNeighborhood] = useState(user.neighborhood || "Phường Trấn Biên");
  const [editUnit, setEditUnit] = useState(user.unit || "Chi đoàn Thanh niên Đồng Nai");

  useEffect(() => {
    let active = true;
    void masterDataService.getWards().then((res) => {
      if (active && res.success) setWards(res.data);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const savedDuty = localStorage.getItem("cp_vol_duty_status");
    if (savedDuty === "busy" || savedDuty === "available") setDutyStatus(savedDuty);

    const savedRadius = localStorage.getItem("cp_vol_radius");
    if (savedRadius) setDispatchRadius(parseInt(savedRadius, 10));

    const savedSound = localStorage.getItem("cp_vol_sound");
    if (savedSound !== null) setSoundAlerts(savedSound === "true");

    const savedCam = localStorage.getItem("cp_vol_cam");
    if (savedCam !== null) setAutoOpenCam(savedCam === "true");

    const savedProfile = localStorage.getItem("cp_vol_profile_override");
    if (savedProfile) {
      try {
        const parsed = JSON.parse(savedProfile) as Partial<typeof user>;
        setUser({
          ...user,
          name: parsed.name || user.name,
          phone: parsed.phone || user.phone,
          neighborhood: parsed.neighborhood || user.neighborhood,
          unit: parsed.unit || user.unit,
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
      setEditUnit(user.unit || "Chi đoàn Thanh niên Đồng Nai");
    }
  }, [user, isEditing]);

  const showToast = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(null), 2500);
  };

  const handleRadiusChange = (radius: number) => {
    setDispatchRadius(radius);
    localStorage.setItem("cp_vol_radius", String(radius));
    showToast(`Đã chỉnh bán kính quét nhiệm vụ: ${radius >= 1000 ? `${radius / 1000}km` : `${radius}m`}`);
  };

  const handleSizeChange = (next: TextSizeLevel) => {
    setTextSize(next);
    const label = next === "small" ? "Nhỏ (A-)" : next === "large" ? "Lớn (A+)" : "Mặc định (A)";
    showToast(`Đã đổi cỡ chữ sang ${label}`);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = editName.trim() || user.name;
    const trimmedPhone = editPhone.trim() || user.phone;
    const trimmedNeighborhood = editNeighborhood.trim() || "Phường Trấn Biên";
    const trimmedUnit = editUnit.trim() || "Chi đoàn Thanh niên Đồng Nai";

    const updated = {
      ...user,
      name: trimmedName,
      phone: trimmedPhone,
      neighborhood: trimmedNeighborhood,
      unit: trimmedUnit,
    };
    setUser(updated);
    localStorage.setItem(
      "cp_vol_profile_override",
      JSON.stringify({
        name: trimmedName,
        phone: trimmedPhone,
        neighborhood: trimmedNeighborhood,
        unit: trimmedUnit,
      }),
    );
    setIsEditing(false);
    showToast("Đã cập nhật thông tin đoàn viên");
  };

  const wardNames = wards.length > 0 ? wards.map((w) => w.name) : ["Phường Trấn Biên", "Phường Tam Hiệp", "Phường Long Bình", "Phường Biên Hòa"];

  return (
    <main id="main" className={volStyles.dashboard} data-large={isLargeTextMode}>
      <section className={volStyles.intro} aria-labelledby="vol-profile-title">
        <div>
          <p>Tỉnh Đồng Nai · {wards.length || 95} Phường/Xã</p>
          <h1 id="vol-profile-title">Hồ sơ &amp; Cài đặt Tình nguyện viên</h1>
        </div>
        <div role="tablist" aria-label="Mục hồ sơ tình nguyện viên" className="flex flex-wrap gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "profile"}
            className={`${styles.areaPill} ${activeTab === "profile" ? styles.areaPillActive : ""}`}
            onClick={() => setActiveTab("profile")}
          >
            <User size={15} aria-hidden="true" /> Hồ sơ đoàn viên
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "settings"}
            className={`${styles.areaPill} ${activeTab === "settings" ? styles.areaPillActive : ""}`}
            onClick={() => setActiveTab("settings")}
          >
            <Sliders size={15} aria-hidden="true" /> Cài đặt tác nghiệp
          </button>
        </div>
      </section>

      <div className="w-[min(1240px,calc(100%-28px))] lg:w-[min(1240px,calc(100%-48px))] mx-auto pt-4 space-y-4">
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
            <section className={styles.localPanel} aria-labelledby="vol-info-heading">
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <h2 id="vol-info-heading" className="!mb-0">Thông tin đoàn viên</h2>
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
                <form onSubmit={handleSaveProfile} className="space-y-3 text-sm">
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
                      required
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--text)] outline-none focus:border-[var(--blue)]"
                    />
                  </label>

                  <label className="grid gap-1">
                    <span className="text-xs font-semibold text-[var(--muted)]">Địa bàn phụ trách</span>
                    <select
                      value={editNeighborhood}
                      onChange={(e) => setEditNeighborhood(e.target.value)}
                      className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--text)] outline-none focus:border-[var(--blue)]"
                    >
                      {wardNames.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="grid gap-1">
                    <span className="text-xs font-semibold text-[var(--muted)]">Đơn vị</span>
                    <input
                      type="text"
                      value={editUnit}
                      onChange={(e) => setEditUnit(e.target.value)}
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
                      <Phone size={14} aria-hidden="true" /> {user.phone}
                    </dd>
                  </div>
                  <div>
                    <dt>Địa bàn phụ trách:</dt>
                    <dd style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      <MapPin size={14} aria-hidden="true" /> {user.neighborhood || "Phường Trấn Biên"}, Đồng Nai
                    </dd>
                  </div>
                  <div>
                    <dt>Đơn vị:</dt>
                    <dd>{user.unit || "Chi đoàn Thanh niên Đồng Nai"}</dd>
                  </div>
                  <div>
                    <dt>Trạng thái:</dt>
                    <dd style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#0D9488" }}>
                      <ShieldCheck size={15} aria-hidden="true" /> Đã cấp quyền xác minh hiện trường
                    </dd>
                  </div>
                  <div style={{ alignItems: "center" }}>
                    <dt>Sẵn sàng tác nghiệp:</dt>
                    <dd>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={dutyStatus === "available"}
                        onClick={() => {
                          const next = dutyStatus === "available" ? "busy" : "available";
                          setDutyStatus(next);
                          localStorage.setItem("cp_vol_duty_status", next);
                          showToast(
                            next === "available"
                              ? "Đã chuyển sang trạng thái: Đang nhận việc"
                              : "Đã chuyển sang trạng thái: Đang bận",
                          );
                        }}
                        className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-[var(--line)] bg-[var(--tint)] cursor-pointer transition-colors"
                      >
                        <span
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                            dutyStatus === "available" ? "bg-[#0D9488]" : "bg-amber-500"
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                              dutyStatus === "available" ? "translate-x-6" : "translate-x-1"
                            }`}
                          />
                        </span>
                        <span
                          className="text-xs font-bold"
                          style={{ color: dutyStatus === "available" ? "#0D9488" : "#D97706" }}
                        >
                          {dutyStatus === "available" ? "Đang nhận việc" : "Đang bận"}
                        </span>
                      </button>
                    </dd>
                  </div>
                </dl>
              )}

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px",
                  marginTop: "18px",
                  paddingTop: "14px",
                  borderTop: "1px solid var(--line)",
                }}
              >
                <Link href="/volunteer/history" className={styles.secondary}>
                  Lịch sử xác minh <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    router.push("/auth");
                  }}
                  className={styles.headerControl}
                >
                  <LogOut size={16} aria-hidden="true" style={{ marginRight: "6px" }} /> Đăng xuất
                </button>
              </div>
            </section>

            <section className={styles.localPanel} aria-labelledby="vol-badge-heading">
              <h2 id="vol-badge-heading" style={{ marginBottom: "14px" }}>Điểm cống hiến &amp; Huy hiệu</h2>
              <div className={styles.kpiTile} data-tone="info">
                <span className={styles.kpiIcon}><Award size={20} aria-hidden="true" /></span>
                <div>
                  <strong>{user.verifiedCredits || 28} điểm</strong>
                  <span>Danh hiệu: Tiên phong Đồng Nai</span>
                </div>
              </div>
              <p style={{ marginTop: "12px", color: "var(--muted)", fontSize: ".92em" }}>
                Điểm cống hiến được ghi nhận tự động khi biên bản xác minh thực địa của bạn được cán bộ UBND phường phê duyệt.
              </p>
              <div style={{ marginTop: "14px" }}>
                <Link href="/volunteer" className={styles.primary}>
                  Xem nhiệm vụ gần đây <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </section>
          </div>
        ) : (
          <div className={styles.summaryGrid} style={{ marginTop: 0 }}>
            <section className={styles.localPanel} aria-labelledby="vol-field-settings">
              <h2 id="vol-field-settings" style={{ marginBottom: "14px" }}>Tùy chọn tác nghiệp</h2>
              <div style={{ display: "grid", gap: "16px" }}>
                <div>
                  <strong style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "8px", fontSize: ".95em" }}>
                    <Compass size={16} aria-hidden="true" /> Bán kính quét nhiệm vụ radar
                  </strong>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {[500, 1000, 2000, 5000].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => handleRadiusChange(r)}
                        className={dispatchRadius === r ? styles.primary : styles.secondary}
                        style={{ minHeight: "40px", padding: "6px 14px", fontSize: ".88em" }}
                      >
                        {r >= 1000 ? `${r / 1000} km` : `${r} m`}
                      </button>
                    ))}
                  </div>
                </div>

                <label className={styles.mapToggle} style={{ margin: 0, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={soundAlerts}
                    onChange={() => {
                      const next = !soundAlerts;
                      setSoundAlerts(next);
                      localStorage.setItem("cp_vol_sound", String(next));
                      showToast(next ? "Đã bật chuông báo nhiệm vụ mới" : "Đã tắt chuông báo");
                    }}
                  />
                  <Volume2 size={16} aria-hidden="true" />
                  <span>Âm thanh thông báo khi có nhiệm vụ khẩn cấp mới</span>
                </label>

                <label className={styles.mapToggle} style={{ margin: 0, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={autoOpenCam}
                    onChange={() => {
                      const next = !autoOpenCam;
                      setAutoOpenCam(next);
                      localStorage.setItem("cp_vol_cam", String(next));
                      showToast(next ? "Đã bật mở nhanh camera" : "Đã tắt mở nhanh camera");
                    }}
                  />
                  <Camera size={16} aria-hidden="true" />
                  <span>Ưu tiên mở nhanh camera khi check-in hiện trường</span>
                </label>
              </div>
            </section>

            <section className={styles.localPanel} aria-labelledby="vol-display-settings">
              <h2 id="vol-display-settings" style={{ marginBottom: "14px" }}>Giao diện &amp; Cỡ chữ</h2>
              <div style={{ display: "grid", gap: "16px" }}>
                <div>
                  <strong style={{ display: "block", marginBottom: "8px", fontSize: ".95em" }}>Chế độ sáng / tối</strong>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {[
                      { id: "light", label: "Sáng", icon: Sun },
                      { id: "dark", label: "Tối", icon: Moon },
                      { id: "system", label: "Hệ thống", icon: Laptop },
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
                    <Type size={16} aria-hidden="true" /> Cỡ chữ hiển thị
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
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
