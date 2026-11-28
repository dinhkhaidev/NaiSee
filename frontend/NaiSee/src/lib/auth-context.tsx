"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  getStoredToken,
  setStoredToken,
  UNAUTHORIZED_EVENT_NAME,
} from "@/lib/api/client";
import { toUiRole } from "@/lib/api/domain.adapter";
import {
  authService,
  mapAuthUserToProfile,
  type AuthUserDto,
  type RegisterInput,
} from "@/services/auth.service";
import type { UserProfile, UserRole } from "@/types/incident";

export type TextSizeLevel = "small" | "normal" | "large";

export const DEMO_PHONE_OTP = "123456";

interface AuthContextType {
  role: UserRole;
  user: UserProfile;
  guestSessionId: string;
  textSize: TextSizeLevel;
  isLargeTextMode: boolean;
  isAuthenticated: boolean;
  isVolunteerAuthenticated: boolean;
  isOfficerAuthenticated: boolean;
  isAuthReady: boolean;
  verifiedCitizenPhone: string | null;
  authError: string | null;
  clearAuthError: () => void;
  setUser: (user: UserProfile) => void;
  setTextSize: (size: TextSizeLevel) => void;
  toggleLargeTextMode: () => Promise<void>;
  loginWithPhone: (
    phone: string,
    expectedRoles?: UserRole[],
  ) => Promise<UserProfile | null>;
  registerCitizen: (input: RegisterInput) => Promise<UserProfile | null>;
  verifyCitizenPhoneOtp: (phone: string, otp: string) => Promise<boolean>;
  logout: () => void;
}

const GUEST_CITIZEN_PROFILE: UserProfile = {
  id: "guest-citizen",
  name: "Khách (Chưa đăng nhập)",
  phone: "",
  role: "citizen",
  neighborhood: "Phường Trấn Biên",
  unit: "Công dân cư ngụ",
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function applyTextSizeToDocument(size: TextSizeLevel) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.textSize = size;
  document.documentElement.classList.toggle("text-lg-mode", size === "large");
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<UserRole>("citizen");
  const [user, setUser] = useState<UserProfile>(GUEST_CITIZEN_PROFILE);
  const [guestSessionId, setGuestSessionId] =
    useState<string>("guest-session-init");
  const [textSize, setTextSizeState] = useState<TextSizeLevel>("normal");
  const isLargeTextMode = textSize === "large";
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isVolunteerAuthenticated, setIsVolunteerAuthenticated] =
    useState<boolean>(false);
  const [isOfficerAuthenticated, setIsOfficerAuthenticated] =
    useState<boolean>(false);
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [verifiedCitizenPhone, setVerifiedCitizenPhone] = useState<
    string | null
  >(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const resetToGuest = useCallback(() => {
    authService.logout();
    setIsAuthenticated(false);
    setIsVolunteerAuthenticated(false);
    setIsOfficerAuthenticated(false);
    setVerifiedCitizenPhone(null);
    setRoleState("citizen");
    setUser(GUEST_CITIZEN_PROFILE);
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("cp_verified_citizen_phone");
      localStorage.removeItem("cp_current_role");
      localStorage.removeItem("cp_vol_auth");
      localStorage.removeItem("cp_off_auth");
    }
  }, []);

  const applyAuthenticatedUser = useCallback((dto: AuthUserDto) => {
    const uiRole = toUiRole(dto.role);
    const profile = mapAuthUserToProfile(dto);

    setUser(profile);
    setRoleState(uiRole);
    setIsAuthenticated(true);
    setAuthError(null);

    const volAuth =
      uiRole === "volunteer" || uiRole === "officer" || uiRole === "admin";
    const offAuth = uiRole === "officer" || uiRole === "admin";
    setIsVolunteerAuthenticated(volAuth);
    setIsOfficerAuthenticated(offAuth);

    const citizenPhone = uiRole === "citizen" ? dto.phone : null;
    setVerifiedCitizenPhone(citizenPhone);

    const savedSize =
      typeof window !== "undefined"
        ? (localStorage.getItem("cp_text_size") as TextSizeLevel | null)
        : null;
    const resolvedSize: TextSizeLevel = dto.largeTextMode
      ? "large"
      : savedSize === "small"
        ? "small"
        : "normal";

    setTextSizeState(resolvedSize);
    applyTextSizeToDocument(resolvedSize);

    if (typeof window !== "undefined") {
      localStorage.setItem("cp_current_role", uiRole);
      localStorage.setItem("cp_text_size", resolvedSize);
      localStorage.setItem("cp_large_text_mode", String(dto.largeTextMode));
      if (volAuth) localStorage.setItem("cp_vol_auth", "true");
      else localStorage.removeItem("cp_vol_auth");
      if (offAuth) localStorage.setItem("cp_off_auth", "true");
      else localStorage.removeItem("cp_off_auth");
      if (citizenPhone) {
        sessionStorage.setItem("cp_verified_citizen_phone", citizenPhone);
      } else {
        sessionStorage.removeItem("cp_verified_citizen_phone");
      }
    }
    return profile;
  }, []);

  useEffect(() => {
    let active = true;

    let storedSession = localStorage.getItem("cp_guest_session_id");
    if (!storedSession) {
      storedSession = `guest-${Math.random().toString(36).substring(2, 9)}-${Date.now()}`;
      localStorage.setItem("cp_guest_session_id", storedSession);
    }
    setGuestSessionId(storedSession);

    const savedSize = localStorage.getItem("cp_text_size") as TextSizeLevel | null;
    const savedLargeText = localStorage.getItem("cp_large_text_mode") === "true";
    const initialSize: TextSizeLevel =
      savedSize === "small" || savedSize === "normal" || savedSize === "large"
        ? savedSize
        : savedLargeText
          ? "large"
          : "normal";
    setTextSizeState(initialSize);
    applyTextSizeToDocument(initialSize);

    const handleUnauthorized = () => {
      if (active) {
        resetToGuest();
      }
    };
    window.addEventListener(UNAUTHORIZED_EVENT_NAME, handleUnauthorized);

    async function hydrateSession() {
      const token = getStoredToken();
      if (!token) {
        if (active) setIsAuthReady(true);
        return;
      }

      const res = await authService.me();
      if (!active) return;

      if (res.success) {
        applyAuthenticatedUser(res.data);
      } else {
        resetToGuest();
      }
      setIsAuthReady(true);
    }

    void hydrateSession();

    return () => {
      active = false;
      window.removeEventListener(UNAUTHORIZED_EVENT_NAME, handleUnauthorized);
    };
  }, [applyAuthenticatedUser, resetToGuest]);

  const setTextSize = useCallback(
    (size: TextSizeLevel) => {
      setTextSizeState(size);
      applyTextSizeToDocument(size);
      if (typeof window !== "undefined") {
        localStorage.setItem("cp_text_size", size);
        localStorage.setItem("cp_large_text_mode", String(size === "large"));
      }
      if (getStoredToken()) {
        void authService.updatePreferences(size === "large").then((res) => {
          if (!res.success) {
            setAuthError(res.error.message);
          }
        });
      }
    },
    [],
  );

  const toggleLargeTextMode = useCallback(async () => {
    const nextSize: TextSizeLevel = textSize === "large" ? "normal" : "large";
    setTextSizeState(nextSize);
    applyTextSizeToDocument(nextSize);
    if (typeof window !== "undefined") {
      localStorage.setItem("cp_text_size", nextSize);
      localStorage.setItem("cp_large_text_mode", String(nextSize === "large"));
    }

    if (getStoredToken()) {
      const res = await authService.updatePreferences(nextSize === "large");
      if (res.success) {
        applyAuthenticatedUser(res.data);
      } else {
        setAuthError(res.error.message);
      }
    }
  }, [applyAuthenticatedUser, textSize]);

  const loginWithPhone = useCallback(
    async (
      phone: string,
      expectedRoles?: UserRole[],
    ): Promise<UserProfile | null> => {
      setAuthError(null);
      const trimmedPhone = phone.trim();
      let res = await authService.login(trimmedPhone);
      if (
        !res.success &&
        res.error.code === "UNAUTHORIZED" &&
        (!expectedRoles || expectedRoles.includes("citizen"))
      ) {
        res = await authService.register({ phone: trimmedPhone });
      }
      if (!res.success) {
        setAuthError(res.error.message);
        return null;
      }

      const uiRole = toUiRole(res.data.user.role);
      if (expectedRoles && !expectedRoles.includes(uiRole)) {
        setStoredToken(null);
        setAuthError(
          `Số điện thoại này thuộc vai trò "${uiRole}", không có quyền vào cổng đã chọn.`,
        );
        return null;
      }

      return applyAuthenticatedUser(res.data.user);
    },
    [applyAuthenticatedUser],
  );

  const registerCitizen = useCallback(
    async (input: RegisterInput): Promise<UserProfile | null> => {
      setAuthError(null);
      const res = await authService.register({
        ...input,
        phone: input.phone.trim(),
        fullName: input.fullName?.trim() || undefined,
      });
      if (!res.success) {
        setAuthError(res.error.message);
        return null;
      }
      return applyAuthenticatedUser(res.data.user);
    },
    [applyAuthenticatedUser],
  );

  const verifyCitizenPhoneOtp = useCallback(
    async (phone: string, otp: string): Promise<boolean> => {
      if (otp.trim() !== DEMO_PHONE_OTP) return false;
      const profile = await loginWithPhone(phone, ["citizen"]);
      return Boolean(profile);
    },
    [loginWithPhone],
  );

  const logout = useCallback(() => {
    setAuthError(null);
    resetToGuest();
  }, [resetToGuest]);

  return (
    <AuthContext.Provider
      value={{
        role,
        user,
        guestSessionId,
        textSize,
        isLargeTextMode,
        isAuthenticated,
        isVolunteerAuthenticated,
        isOfficerAuthenticated,
        isAuthReady,
        verifiedCitizenPhone,
        authError,
        clearAuthError,
        setUser,
        setTextSize,
        toggleLargeTextMode,
        loginWithPhone,
        registerCitizen,
        verifyCitizenPhoneOtp,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
