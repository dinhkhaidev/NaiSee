"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { Incident as DemoIncident } from "@/lib/incidents-data";
import type { Incident as StoredIncident } from "@/types/incident";
import { useAuth } from "@/lib/auth-context";
import { getAdditionalSupportCount, getPublicReportStatus } from "@/lib/report-progress";
import { issuesService } from "@/services/issues.service";
import {
  X,
  MapPin,
  Clock,
  ThumbsUp,
  ExternalLink,
  ShieldCheck,
  Building2,
} from "lucide-react";

interface IncidentDetailPanelProps {
  incident: DemoIncident | StoredIncident | null;
  onClose: () => void;
  onSupportSuccess?: (id: string) => void;
  publicView?: boolean;
  compact?: boolean;
}

export function IncidentDetailPanel({
  incident,
  onClose,
  onSupportSuccess,
  publicView,
  compact = false,
}: IncidentDetailPanelProps) {
  const { role, isAuthenticated } = useAuth();
  const [hasSupported, setHasSupported] = useState(false);
  const [isSupporting, setIsSupporting] = useState(false);
  const [supportNote, setSupportNote] = useState<string | null>(null);
  const [supportCount, setSupportCount] = useState(incident?.confirmationsCount || 0);

  React.useEffect(() => {
    if (incident) {
      setSupportCount(incident.confirmationsCount);
      setHasSupported(false);
      setSupportNote(null);
    }
  }, [incident]);

  if (!incident) return null;

  const additionalSupportCount = getAdditionalSupportCount(supportCount);
  const canShowSupportButton = incident.status !== "resolved";

  const handleSupport = async () => {
    if (hasSupported || isSupporting) return;
    if (!isAuthenticated || (role !== "citizen" && role !== "volunteer")) {
      setSupportNote("Vui lòng đăng nhập tài khoản Người dân để bấm 'Tôi cũng gặp'.");
      return;
    }

    setIsSupporting(true);
    setSupportNote(null);
    try {
      const res = await issuesService.meToo(incident.code || incident.id);
      if (res.success) {
        setHasSupported(true);
        setSupportCount(res.data.reportCount);
        onSupportSuccess?.(incident.id);
      } else if (res.error.code === "CONFLICT") {
        setHasSupported(true);
        setSupportNote(res.error.message);
      } else {
        setSupportNote(res.error.message);
      }
    } finally {
      setIsSupporting(false);
    }
  };

  const getStatusMeta = (status: string) => {
    switch (status) {
      case "resolved":
        return {
          badge:
            "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
          dot: "bg-emerald-500",
        };
      case "in_progress":
        return {
          badge:
            "bg-sky-500/12 text-[#0077B6] dark:text-[#48CAE4] border-[#0077B6]/25 dark:border-[#48CAE4]/30",
          dot: "bg-[#0077B6] dark:bg-[#48CAE4]",
        };
      default:
        return {
          badge:
            "bg-rose-500/12 text-rose-600 dark:text-rose-300 border-rose-500/25",
          dot: "bg-rose-500",
        };
    }
  };

  const statusMeta = getStatusMeta(incident.status);
  const areaText = incident.neighborhood
    ? incident.neighborhood.toLowerCase().includes("đồng nai")
      ? incident.neighborhood
      : `${incident.neighborhood}, Tỉnh Đồng Nai`
    : "Tỉnh Đồng Nai";

  return (
    <div
      className={`absolute inset-x-0 bottom-0 sm:left-auto bg-white/95 dark:bg-[#05153D]/95 backdrop-blur-2xl rounded-t-[24px] sm:rounded-[22px] border border-[#0077B6]/18 dark:border-[#48CAE4]/25 shadow-[0_24px_60px_-15px_rgba(3,4,94,0.28)] dark:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65)] flex flex-col z-[500] overflow-hidden transition-all duration-200 ${
        compact
          ? "sm:bottom-3 sm:right-3 sm:w-[340px] max-h-[calc(100%-60px)]"
          : "sm:bottom-5 sm:right-5 sm:w-[420px] max-h-[calc(100%-96px)]"
      }`}
    >
      {/* Mobile Top Drag Indicator */}
      <div className="sm:hidden flex items-center justify-center pt-2.5 pb-1">
        <div className="w-10 h-1 rounded-full bg-slate-300/80 dark:bg-slate-600/80" />
      </div>

      {/* Header */}
      <div className="px-4 pt-3.5 pb-3.5 sm:px-5 sm:pt-4.5 sm:pb-4 border-b border-slate-200/80 dark:border-white/10 bg-gradient-to-b from-[#F4FBFF]/90 to-white/40 dark:from-[#071D52]/80 dark:to-transparent flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 mb-2 flex-wrap">
            <span className="font-mono text-[11px] font-bold tracking-wide px-2 py-0.5 rounded-md bg-[#0077B6]/10 dark:bg-[#48CAE4]/15 text-[#0077B6] dark:text-[#90E0EF] border border-[#0077B6]/15 dark:border-[#48CAE4]/20">
              {incident.code}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusMeta.badge}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
              {publicView ? getPublicReportStatus(incident) : incident.statusLabel}
            </span>
            {incident.categoryLabel && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/8 text-slate-600 dark:text-slate-300">
                {incident.categoryLabel}
              </span>
            )}
          </div>
          <h3 className="text-[16px] sm:text-[17px] font-bold tracking-tight text-[#03045E] dark:text-white leading-snug">
            {incident.title}
          </h3>
        </div>

        <button
          onClick={onClose}
          className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-300 bg-slate-100/80 dark:bg-white/8 hover:bg-slate-200/80 dark:hover:bg-white/15 hover:text-[#03045E] dark:hover:text-white transition-colors cursor-pointer"
          aria-label="Đóng bảng chi tiết"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="p-4 sm:p-5 space-y-4 overflow-y-auto max-h-[calc(85vh-150px)] text-sm">
        {incident.imageUrl && (
          <div className="group relative rounded-2xl overflow-hidden aspect-[16/9] bg-slate-100 dark:bg-[#020824] ring-1 ring-black/5 dark:ring-white/10 shadow-sm">
            <img
              src={incident.imageUrl}
              alt={incident.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/45 to-transparent" />
            <span className="pointer-events-none absolute bottom-2.5 left-3 text-[11px] font-medium text-white/95 bg-black/35 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-white/15">
              Ảnh hiện trường
            </span>
          </div>
        )}

        <p className="text-[13.5px] text-slate-600 dark:text-slate-300 leading-relaxed">
          {incident.description}
        </p>

        {/* Metadata Card */}
        <div className="rounded-2xl bg-slate-50/90 dark:bg-[#020B2A]/70 p-3.5 space-y-2.5 text-xs border border-slate-200/75 dark:border-white/10">
          <div className="flex items-start gap-2.5 text-[#03045E] dark:text-white">
            <div className="w-7 h-7 rounded-lg bg-[#0077B6]/10 dark:bg-[#48CAE4]/15 flex items-center justify-center shrink-0 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-[#0077B6] dark:text-[#48CAE4]" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold leading-snug">{incident.address}</p>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5">{areaText}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-200/70 dark:border-white/10">
            <div className="w-7 h-7 rounded-lg bg-slate-200/70 dark:bg-white/8 flex items-center justify-center shrink-0">
              <Clock className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
            </div>
            <span>
              Tiếp nhận:{" "}
              <strong className="font-semibold text-[#03045E] dark:text-white">
                {new Date(incident.createdAt).toLocaleDateString("vi-VN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                })}
              </strong>
            </span>
          </div>

          {incident.assignedUnit && (
            <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-200/70 dark:border-white/10">
              <div className="w-7 h-7 rounded-lg bg-[#0077B6]/10 dark:bg-[#48CAE4]/15 flex items-center justify-center shrink-0">
                <Building2 className="w-3.5 h-3.5 text-[#0077B6] dark:text-[#48CAE4]" />
              </div>
              <span className="truncate">
                Đơn vị:{" "}
                <strong className="font-semibold text-[#03045E] dark:text-white">
                  {incident.assignedUnit}
                </strong>
              </span>
            </div>
          )}
        </div>

        {incident.resolvedImageUrl && (
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/8 dark:bg-emerald-500/10 p-3 space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold text-xs">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Đã nghiệm thu bằng hình ảnh thực địa</span>
            </div>
            <div className="rounded-xl overflow-hidden aspect-video ring-1 ring-emerald-500/20">
              <img
                src={incident.resolvedImageUrl}
                alt="Kết quả xử lý"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="px-4 py-3 sm:px-5 sm:py-3.5 bg-slate-50/90 dark:bg-[#031136]/95 border-t border-slate-200/80 dark:border-white/10 space-y-2">
        <div className="flex items-center justify-between gap-2.5">
          {canShowSupportButton && (
            <button
              type="button"
              onClick={() => void handleSupport()}
              disabled={hasSupported || isSupporting}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer ${
                hasSupported
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-white dark:bg-[#071D52] hover:bg-slate-100 dark:hover:bg-[#0A266A] text-[#03045E] dark:text-white border border-slate-200 dark:border-white/15 shadow-xs"
              }`}
            >
              <ThumbsUp className={`w-3.5 h-3.5 ${hasSupported ? "fill-white" : ""}`} />
              <span className="truncate">
                {hasSupported
                  ? "Đã ghi nhận"
                  : isSupporting
                    ? "Đang gửi..."
                    : "Tôi cũng gặp"}
              </span>
              {additionalSupportCount > 0 && (
                <span
                  className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[11px] font-mono tabular-nums ${
                    hasSupported
                      ? "bg-white/20 text-white"
                      : "bg-[#0077B6]/10 dark:bg-[#48CAE4]/15 text-[#0077B6] dark:text-[#90E0EF]"
                  }`}
                  aria-label={`${additionalSupportCount} người cũng gặp sự cố này`}
                >
                  {additionalSupportCount}
                </span>
              )}
            </button>
          )}

          <Link
            href={`/reports/${incident.code || incident.id}`}
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#0077B6] to-[#0096C7] hover:from-[#023E8A] hover:to-[#0077B6] text-white shadow-sm hover:shadow-md transition-all active:scale-[0.98] ${
              !canShowSupportButton ? "w-full" : "shrink-0"
            }`}
          >
            <span>Xem hồ sơ đầy đủ</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
        {supportNote && (
          <p className="text-[11px] text-[#23537A] dark:text-[#90E0EF]" role="status">
            {supportNote}
          </p>
        )}
      </div>
    </div>
  );
}
