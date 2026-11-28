"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ShieldCheck,
  Bike,
  Building2,
  User,
  Phone,
  CheckCircle2,
  AlertCircle,
  KeyRound,
} from "lucide-react";
import { SimulatedOtpBox } from "@/components/auth/SimulatedOtpBox";
import { useSimulatedOtp } from "@/hooks/use-simulated-otp";
import { useAuth } from "@/lib/auth-context";
import type { UserRole } from "@/types/incident";
import styles from "@/app/home.module.css";

const QUICK_FILL_ACCOUNTS = [
  { label: "Chị Hoa – Cư dân Long Khánh", phone: "0901000005" },
  { label: "Anh Minh Khôi – Long Thành", phone: "0901000006" },
  { label: "Bạn Hùng – Đoàn viên thanh niên", phone: "0901000003" },
  { label: "Quản trị viên Cổng Tỉnh Đồng Nai", phone: "0901000099" },
] as const;

type AuthTab = "login" | "register";

function resolvePostLoginDestination(
  role: UserRole,
  redirectParam: string | null,
): string {
  const roleDefault =
    role === "officer" || role === "admin"
      ? "/admin"
      : role === "volunteer"
        ? "/volunteer"
        : "/my-reports";

  if (!redirectParam || !redirectParam.startsWith("/")) {
    return roleDefault;
  }
  if (redirectParam.startsWith("/admin")) {
    return role === "officer" || role === "admin" ? redirectParam : roleDefault;
  }
  if (redirectParam.startsWith("/volunteer")) {
    return role === "volunteer" || role === "officer" || role === "admin"
      ? redirectParam
      : roleDefault;
  }
  return redirectParam;
}

function UnifiedAuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams?.get("redirect") || null;
  const { isLargeTextMode, loginWithPhone, registerCitizen, authError, clearAuthError } = useAuth();

  const [activeTab, setActiveTab] = useState<AuthTab>("login");

  // Passwordless OTP login state
  const [loginPhone, setLoginPhone] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const otp = useSimulatedOtp();

  // Register form state (passwordless phone onboarding)
  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regRole, setRegRole] = useState<"citizen" | "volunteer">("citizen");
  const [agreedTerms, setAgreedTerms] = useState(true);

  // Status feedback
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleRequestOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    clearAuthError();
    otp.requestOtp(loginPhone);
  };

  // Verify simulated OTP then call POST /api/v1/auth/login with { phone } (passwordless)
  const handleVerifyOtpLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    clearAuthError();

    if (!otp.validateEnteredOtp()) {
      return;
    }

    setIsLoading(true);
    try {
      const profile = await loginWithPhone(loginPhone.trim());
      if (!profile) {
        setErrorMessage("Đăng nhập thất bại. Vui lòng kiểm tra SĐT hoặc kết nối Backend.");
        return;
      }

      const destination = resolvePostLoginDestination(profile.role, redirectParam);
      if (profile.role === "officer" || profile.role === "admin") {
        setSuccessMessage("Đăng nhập OTP thành công với vai trò Cán bộ điều phối. Đang chuyển hướng...");
      } else if (profile.role === "volunteer") {
        setSuccessMessage("Đăng nhập OTP thành công với vai trò Tình nguyện viên. Đang chuyển hướng...");
      } else {
        setSuccessMessage("Đăng nhập OTP thành công với vai trò Người dân. Đang chuyển hướng...");
      }
      router.push(destination);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    clearAuthError();

    if (!regName.trim() || !regPhone.trim()) {
      setErrorMessage("Vui lòng điền đầy đủ họ tên và số điện thoại.");
      return;
    }
    if (!agreedTerms) {
      setErrorMessage("Vui lòng đồng ý với điều khoản sử dụng nền tảng.");
      return;
    }

    setIsLoading(true);
    try {
      const profile = await registerCitizen({
        fullName: regName.trim(),
        phone: regPhone.trim(),
      });
      if (!profile) {
        setErrorMessage("Đăng ký thất bại. Số điện thoại có thể đã tồn tại.");
        return;
      }
      setSuccessMessage("Đăng ký tài khoản Công dân thành công. Đang chuyển hướng...");
      router.push(resolvePostLoginDestination(profile.role, redirectParam));
    } finally {
      setIsLoading(false);
    }
  };

  const displayError = otp.otpError || authError || errorMessage;

  return (
    <div className={styles.home} data-large={isLargeTextMode}>
      <main id="main" className={`${styles.container} ${styles.explore}`} style={{ paddingBottom: "48px" }}>
        <header className={styles.myReportsHeader}>
          <div>
            <h1>Đăng nhập NaiSee</h1>
            <p>Phường Trấn Biên, Đồng Nai · Nhập số điện thoại để đăng nhập hoặc tạo tài khoản mới.</p>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT: Main Auth Form Card (7 cols) */}
          <section className={`${styles.localPanel} lg:col-span-7`} aria-label="Biểu mẫu xác thực">
            {/* Tab Switcher */}
            <div className={styles.areaPills} style={{ marginTop: 0, marginBottom: "18px" }} role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "login"}
                className={`${styles.areaPill} ${activeTab === "login" ? styles.areaPillActive : ""}`}
                onClick={() => {
                  setActiveTab("login");
                  setErrorMessage(null);
                  setSuccessMessage(null);
                  clearAuthError();
                }}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "register"}
                className={`${styles.areaPill} ${activeTab === "register" ? styles.areaPillActive : ""}`}
                onClick={() => {
                  setActiveTab("register");
                  setErrorMessage(null);
                  setSuccessMessage(null);
                  clearAuthError();
                }}
              >
                Đăng ký
              </button>
            </div>

            {displayError && (
              <div
                role="alert"
                style={{
                  padding: "10px 12px",
                  marginBottom: "14px",
                  borderRadius: "6px",
                  border: "1px solid #DC2626",
                  background: "#FEF2F2",
                  color: "#991B1B",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: ".92em",
                  fontWeight: 600,
                }}
              >
                <AlertCircle size={17} aria-hidden="true" />
                <span>{displayError}</span>
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                style={{
                  padding: "10px 12px",
                  marginBottom: "14px",
                  borderRadius: "6px",
                  border: "1px solid #0D9488",
                  background: "#F0FDFA",
                  color: "#115E59",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: ".92em",
                  fontWeight: 600,
                }}
              >
                <CheckCircle2 size={17} aria-hidden="true" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* TAB 1: PASSWORDLESS OTP LOGIN FORM */}
            {activeTab === "login" && (
              <form
                onSubmit={otp.step === "phone" ? handleRequestOtp : handleVerifyOtpLogin}
                style={{ display: "grid", gap: "14px" }}
              >
                {otp.step === "phone" ? (
                  <>
                    <label style={{ display: "grid", gap: "5px", fontWeight: 600 }}>
                      <span>Số điện thoại</span>
                      <div className={styles.searchInputWrap}>
                        <Phone size={16} aria-hidden="true" />
                        <input
                          type="tel"
                          required
                          value={loginPhone}
                          onChange={(e) => {
                            setLoginPhone(e.target.value);
                            otp.setOtpError(null);
                            setErrorMessage(null);
                          }}
                          placeholder="09xx xxx xxx"
                          autoComplete="tel"
                        />
                      </div>
                    </label>

                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                      <label className={styles.mapToggle} style={{ margin: 0, cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                        />
                        <span>Ghi nhớ đăng nhập</span>
                      </label>
                    </div>

                    <button type="submit" className={styles.primary} style={{ width: "100%" }}>
                      <span>Tiếp tục</span>
                      <ArrowRight size={17} aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <>
                    <SimulatedOtpBox
                      phone={loginPhone}
                      issuedOtp={otp.issuedOtp}
                      otpInput={otp.otpInput}
                      onOtpChange={(value) => {
                        otp.setOtpInput(value);
                        otp.setOtpError(null);
                        setErrorMessage(null);
                      }}
                      countdown={otp.countdown}
                      isExpired={otp.isExpired}
                      hasError={Boolean(displayError)}
                      onResend={() => {
                        clearAuthError();
                        setErrorMessage(null);
                        otp.resendOtp();
                      }}
                      onChangePhone={() => {
                        clearAuthError();
                        setErrorMessage(null);
                        otp.resetOtp();
                      }}
                    />

                    <button type="submit" disabled={isLoading} className={styles.primary} style={{ width: "100%" }}>
                      <KeyRound size={17} aria-hidden="true" />
                      <span>
                        {isLoading ? "Đang đăng nhập..." : "Đăng nhập"}
                      </span>
                    </button>
                  </>
                )}
              </form>
            )}

            {/* TAB 2: REGISTER FORM (Passwordless phone onboarding) */}
            {activeTab === "register" && (
              <form onSubmit={handleRegisterSubmit} style={{ display: "grid", gap: "14px" }}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label style={{ display: "grid", gap: "5px", fontWeight: 600 }}>
                    <span>Họ và tên *</span>
                    <div className={styles.searchInputWrap}>
                      <User size={16} aria-hidden="true" />
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="Nguyễn Văn A"
                      />
                    </div>
                  </label>

                  <label style={{ display: "grid", gap: "5px", fontWeight: 600 }}>
                    <span>Số điện thoại *</span>
                    <div className={styles.searchInputWrap}>
                      <Phone size={16} aria-hidden="true" />
                      <input
                        type="tel"
                        required
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="09xx xxx xxx"
                      />
                    </div>
                  </label>
                </div>

                <div>
                  <span style={{ display: "block", fontWeight: 600, marginBottom: "8px" }}>
                    Đăng ký với vai trò
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRegRole("citizen")}
                      style={{
                        padding: "12px",
                        borderRadius: "8px",
                        border: regRole === "citizen" ? "2px solid var(--blue)" : "1px solid var(--line)",
                        background: regRole === "citizen" ? "var(--tint)" : "var(--surface)",
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                    >
                      <strong style={{ display: "block", color: "var(--text)" }}>Người dân</strong>
                      <span style={{ fontSize: ".85em", color: "var(--muted)" }}>
                        Gửi phản ánh và theo dõi tiến độ
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRegRole("volunteer")}
                      style={{
                        padding: "12px",
                        borderRadius: "8px",
                        border: regRole === "volunteer" ? "2px solid var(--blue)" : "1px solid var(--line)",
                        background: regRole === "volunteer" ? "var(--tint)" : "var(--surface)",
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                    >
                      <strong style={{ display: "block", color: "var(--text)" }}>Đoàn viên Tình nguyện</strong>
                      <span style={{ fontSize: ".85em", color: "var(--muted)" }}>
                        Tham gia xác minh thực địa
                      </span>
                    </button>
                  </div>
                </div>

                <label className={styles.mapToggle} style={{ margin: 0, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                  />
                  <span>Tôi đồng ý với quy định sử dụng của NaiSee.</span>
                </label>

                <button type="submit" disabled={isLoading} className={styles.primary} style={{ width: "100%" }}>
                  Đăng ký tài khoản
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </form>
            )}

            {/* Quick-fill accounts box */}
            <div className="mt-5 pt-4 border-t border-[var(--line)]">
              <p className="text-xs font-semibold text-[var(--muted)] mb-2.5">
                Tài khoản điền nhanh
              </p>
              <div className="grid gap-2">
                {QUICK_FILL_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.phone}
                    type="button"
                    onClick={() => {
                      setActiveTab("login");
                      otp.resetOtp();
                      setLoginPhone(acc.phone);
                      setErrorMessage(null);
                      setSuccessMessage(null);
                      clearAuthError();
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--tint)]/55 hover:bg-[var(--tint)] hover:border-[var(--blue)] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                  >
                    <span className="text-sm font-medium text-[var(--text)] truncate">
                      {acc.label}
                    </span>
                    <span className="font-mono text-xs font-bold text-[var(--blue)] shrink-0">
                      {acc.phone}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* RIGHT: Portal Info Cards (5 cols, informational only) */}
          <aside className={`${styles.localPanel} lg:col-span-5`} aria-label="Thông tin các cổng truy cập">
            <h2 style={{ marginBottom: "10px" }}>Tài khoản theo vai trò</h2>
            <p className={styles.distanceOrigin} style={{ marginBottom: "14px" }}>
              Sau khi xác thực số điện thoại, hệ thống sẽ chuyển bạn đến đúng giao diện tương ứng.
            </p>

            <div style={{ display: "grid", gap: "10px" }}>
              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: "8px",
                  border: "1px solid var(--line)",
                  background: "var(--tint)",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <span className={styles.kpiIcon}><User size={18} aria-hidden="true" /></span>
                <div>
                  <strong style={{ display: "block", color: "var(--text)" }}>Cổng Người dân</strong>
                  <span style={{ fontSize: ".85em", color: "var(--muted)" }}>Theo dõi phản ánh của tôi và đánh giá kết quả</span>
                </div>
              </div>

              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: "8px",
                  border: "1px solid var(--line)",
                  background: "var(--surface)",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <span className={styles.kpiIcon}><Bike size={18} aria-hidden="true" /></span>
                <div>
                  <strong style={{ display: "block", color: "var(--text)" }}>Cổng Tình nguyện viên</strong>
                  <span style={{ fontSize: ".85em", color: "var(--muted)" }}>Đoàn viên tiếp nhận nhiệm vụ và xác minh hiện trường</span>
                </div>
              </div>

              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: "8px",
                  border: "1px solid var(--line)",
                  background: "var(--surface)",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <span className={styles.kpiIcon}><Building2 size={18} aria-hidden="true" /></span>
                <div>
                  <strong style={{ display: "block", color: "var(--text)" }}>Cổng Cán bộ UBND Phường</strong>
                  <span style={{ fontSize: ".85em", color: "var(--muted)" }}>Điều phối xử lý, phân công và duyệt hồ sơ</span>
                </div>
              </div>
            </div>

            <div style={{ marginTop: "16px", paddingTop: "12px", borderTop: "1px solid var(--line)", display: "flex", alignItems: "flex-start", gap: "8px", fontSize: ".85em", color: "var(--muted)" }}>
              <ShieldCheck size={16} style={{ color: "#0D9488", flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
              <span>Thông tin số điện thoại chỉ dùng để xác thực và cập nhật tiến độ xử lý phản ánh.</span>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default function UnifiedAuthPage() {
  return (
    <Suspense fallback={<div className={styles.home} />}>
      <UnifiedAuthContent />
    </Suspense>
  );
}
