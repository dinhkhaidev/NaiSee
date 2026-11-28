"use client";

import React from "react";
import { RotateCcw } from "lucide-react";

interface SimulatedOtpBoxProps {
  phone: string;
  issuedOtp: string | null;
  otpInput: string;
  onOtpChange: (value: string) => void;
  countdown: number;
  isExpired: boolean;
  hasError?: boolean;
  onResend: () => void;
  onChangePhone: () => void;
  accent?: "blue" | "purple";
}

/** Shared step-2 OTP input with clean civic styling and countdown. */
export function SimulatedOtpBox({
  phone,
  issuedOtp,
  otpInput,
  onOtpChange,
  countdown,
  isExpired,
  hasError = false,
  onResend,
  onChangePhone,
}: SimulatedOtpBoxProps) {
  return (
    <div className="space-y-3.5">
      <div className="px-3.5 py-2.5 rounded-lg bg-[var(--tint)] border border-[var(--line)] flex items-center justify-between gap-2 text-sm">
        <div className="truncate text-[var(--muted)]">
          Mã xác thực gửi tới <strong className="text-[var(--text)] font-semibold">{phone}</strong>
        </div>
        <button
          type="button"
          onClick={onChangePhone}
          className="text-xs font-semibold text-[var(--blue)] hover:underline shrink-0 cursor-pointer"
        >
          Đổi số
        </button>
      </div>

      {issuedOtp && (
        <div
          role="status"
          className="px-3.5 py-2.5 rounded-lg bg-[var(--tint)] border border-[var(--line)] text-xs text-[var(--muted)] flex items-center justify-between gap-2"
        >
          <span>Mã OTP thử nghiệm:</span>
          <strong className="font-mono text-sm tracking-widest text-[var(--blue)] select-all">
            {issuedOtp}
          </strong>
        </div>
      )}

      <div className="space-y-1.5">
        <label className="block text-sm font-semibold text-[var(--text)]">
          Nhập mã xác thực (6 chữ số)
        </label>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          maxLength={6}
          value={otpInput}
          onChange={(e) => onOtpChange(e.target.value.replace(/\D/g, ""))}
          aria-invalid={hasError}
          placeholder="••••••"
          className="w-full text-center tracking-[0.35em] font-mono text-lg py-2.5 px-3 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-[var(--text)] focus:outline-none focus:border-[var(--blue)] font-bold"
        />
        <div className="flex items-center justify-between text-xs text-[var(--muted)] pt-1">
          <button
            type="button"
            onClick={onResend}
            className="inline-flex items-center gap-1 font-semibold text-[var(--blue)] hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Gửi lại mã</span>
          </button>
          <span className={isExpired ? "text-rose-600 font-semibold" : "font-medium"}>
            {isExpired ? "Mã đã hết hạn" : `Còn hiệu lực ${countdown}s`}
          </span>
        </div>
      </div>
    </div>
  );
}
