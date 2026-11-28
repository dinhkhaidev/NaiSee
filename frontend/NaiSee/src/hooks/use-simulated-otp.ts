"use client";

import { useCallback, useEffect, useState } from "react";

export const SIMULATED_OTP_TTL_SECONDS = 60;

/** Generate a 6-digit simulated SMS verification code. */
export function generateSimulatedOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/** Shared state machine for 2-step passwordless simulated OTP authentication. */
export function useSimulatedOtp() {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [issuedOtp, setIssuedOtp] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (step !== "otp" || countdown <= 0) return;
    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step, countdown]);

  const requestOtp = useCallback((phone: string): string | null => {
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 15) {
      setOtpError("Vui lòng nhập số điện thoại hợp lệ (8–15 chữ số).");
      return null;
    }
    const code = generateSimulatedOtp();
    setIssuedOtp(code);
    setOtpInput("");
    setOtpError(null);
    setCountdown(SIMULATED_OTP_TTL_SECONDS);
    setStep("otp");
    return code;
  }, []);

  const resendOtp = useCallback((): string => {
    const code = generateSimulatedOtp();
    setIssuedOtp(code);
    setOtpInput("");
    setOtpError(null);
    setCountdown(SIMULATED_OTP_TTL_SECONDS);
    return code;
  }, []);

  const resetOtp = useCallback(() => {
    setStep("phone");
    setIssuedOtp(null);
    setOtpInput("");
    setOtpError(null);
    setCountdown(0);
  }, []);

  const validateEnteredOtp = useCallback((): boolean => {
    if (!issuedOtp) {
      setOtpError("Vui lòng yêu cầu gửi mã OTP trước.");
      return false;
    }
    if (countdown <= 0) {
      setOtpError("Mã OTP giả lập đã hết hạn. Vui lòng bấm gửi lại mã.");
      return false;
    }
    if (otpInput.trim() !== issuedOtp) {
      setOtpError("Mã xác thực OTP chưa đúng.");
      return false;
    }
    setOtpError(null);
    return true;
  }, [countdown, issuedOtp, otpInput]);

  return {
    step,
    issuedOtp,
    otpInput,
    setOtpInput,
    otpError,
    setOtpError,
    countdown,
    isExpired: step === "otp" && countdown <= 0,
    requestOtp,
    resendOtp,
    resetOtp,
    validateEnteredOtp,
  };
}

