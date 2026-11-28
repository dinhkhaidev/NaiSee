"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Hourglass,
  Layers,
  MapPin,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  dashboardService,
  type DashboardMetricsDto,
} from "@/services/dashboard.service";
import { masterDataService, type WardDto } from "@/services/master-data.service";
import styles from "../home.module.css";

const numberFormat = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });

export default function TransparencyPage() {
  const { isLargeTextMode } = useAuth();
  const [metrics, setMetrics] = useState<DashboardMetricsDto | null>(null);
  const [wards, setWards] = useState<WardDto[]>([]);
  const [selectedWardPublicId, setSelectedWardPublicId] = useState<string>("");
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadWards() {
      const res = await masterDataService.getWards();
      if (active && res.success) {
        setWards(res.data);
      }
    }
    void loadWards();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadPublicMetrics() {
      setLoadError(null);
      const res = await dashboardService.getPublicDashboard({
        wardPublicId: selectedWardPublicId || undefined,
      });
      if (!active) return;
      if (res.success) {
        setMetrics(res.data);
      } else {
        setLoadError(res.error.message);
      }
    }
    void loadPublicMetrics();
    return () => {
      active = false;
    };
  }, [selectedWardPublicId]);

  const activeWardName =
    wards.find((w) => w.publicId === selectedWardPublicId)?.name ??
    "Toàn tỉnh Đồng Nai";

  const totalReports = metrics?.totalReports ?? 0;
  const totalIssues = metrics?.totalIssues ?? 0;
  const resolvedCount = metrics?.resolvedCount ?? 0;
  const resolvedRate = metrics?.resolvedRate ?? 0;
  const pendingCount = metrics?.pendingCount ?? 0;
  const avgResolutionDays = metrics?.avgResolutionDays ?? 0;

  return (
    <div className={styles.home} data-large={isLargeTextMode}>
      <main className={`${styles.container} ${styles.explore} pb-12 space-y-5`}>
        <div className="space-y-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--blue)] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Về trang chủ NaiSee</span>
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--text)]">
                Cổng Minh Bạch Đô Thị Tỉnh Đồng Nai
              </h1>
              <p className="text-sm text-[var(--muted)] !mb-0 max-w-2xl">
                Công khai dữ liệu tiếp nhận, tiến độ cam kết SLA và hiệu suất xử lý phản ánh tại {activeWardName}.
              </p>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="transparency-ward-select"
                  className="text-xs font-semibold text-[var(--muted)]"
                >
                  Lọc theo phường / xã
                </label>
                <select
                  id="transparency-ward-select"
                  value={selectedWardPublicId}
                  onChange={(e) => setSelectedWardPublicId(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[var(--panel)] border border-[var(--line)] text-sm font-semibold text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--blue)]"
                >
                  <option value="">Toàn tỉnh Đồng Nai ({wards.length || 23} địa bàn)</option>
                  {wards.map((w) => (
                    <option key={w.publicId} value={w.publicId}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
              <Link className={styles.more} href="/reports">
                Xem danh sách phản ánh <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        {loadError && (
          <p className={styles.distanceOrigin} role="alert">
            Không thể tải dữ liệu minh bạch: {loadError}
          </p>
        )}

        {/* 4 Metric cards using homepage KPI format */}
        <section className={styles.localPanel} aria-labelledby="transparency-overview-title">
          <div className={styles.sectionIntro}>
            <div>
              <h2 id="transparency-overview-title">NaiSee trong những con số</h2>
              <p className={styles.summarySubtitle}>
                {metrics
                  ? `${activeWardName} · ${totalIssues} hồ sơ sự cố đã tổng hợp từ hệ thống xử lý`
                  : "Đang tải số liệu tổng hợp từ máy chủ…"}
              </p>
            </div>
            <Link className={styles.more} href="/nearby-reports">
              Xem bản đồ <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>

          <div className={styles.summaryKpiRow}>
            <div className={styles.kpiTile}>
              <span className={styles.kpiIcon}>
                <FileText size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>{metrics ? totalReports : "…"}</strong>
                <span>Tổng lượt phản ánh</span>
              </div>
            </div>

            <div className={styles.kpiTile} data-tone="success">
              <span className={styles.kpiIcon}>
                <CheckCircle2 size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>
                  {metrics ? resolvedCount : "…"}{" "}
                  {metrics && <small>({numberFormat.format(resolvedRate)}%)</small>}
                </strong>
                <span>Đã hoàn thành</span>
              </div>
            </div>

            <div className={styles.kpiTile} data-tone="warning">
              <span className={styles.kpiIcon}>
                <Hourglass size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>{metrics ? pendingCount : "…"}</strong>
                <span>Đang theo dõi xử lý</span>
              </div>
            </div>

            <div className={styles.kpiTile} data-tone="info">
              <span className={styles.kpiIcon}>
                <Clock size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>
                  {metrics ? `${numberFormat.format(avgResolutionDays)} ngày` : "…"}
                </strong>
                <span>Thời gian xử lý trung bình</span>
              </div>
            </div>
          </div>
        </section>

        {/* Category breakdown */}
        <section className={styles.localPanel} aria-labelledby="category-metrics-title">
          <div className={styles.sectionIntro}>
            <div>
              <h2 id="category-metrics-title">Hiệu suất theo Danh mục ({activeWardName})</h2>
              <p className={styles.summarySubtitle}>
                Tỷ lệ hồ sơ đã nghiệm thu và cơ cấu phản ánh theo nhóm sự cố
              </p>
            </div>
          </div>

          <div className={styles.summaryGrid}>
            {(metrics?.byCategory ?? []).map((cat) => {
              const rate =
                cat.totalIssues > 0
                  ? Math.round((cat.resolvedCount / cat.totalIssues) * 100)
                  : 0;
              return (
                <article key={cat.categoryPublicId} className={styles.summaryCard}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="mt-0.5 inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[var(--tint)] text-[var(--blue)] shrink-0">
                        <Layers className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3>{cat.name}</h3>
                        <p className="!mt-0.5 text-xs text-[var(--muted)]">
                          Chiếm {cat.percentage}% tổng số hồ sơ đang xem
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[var(--tint)] text-[var(--blue)] font-mono font-bold text-xs shrink-0">
                      {rate}%
                    </span>
                  </div>

                  <div className={`${styles.metricTrack} mt-3`} aria-hidden="true">
                    <span style={{ width: `${rate}%` }} />
                  </div>

                  <p className={styles.summaryAverage}>
                    Đã hoàn thành <strong>{cat.resolvedCount}</strong> / {cat.totalIssues} hồ sơ
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Ward details */}
        <section className={styles.localPanel} aria-labelledby="neighborhood-metrics-title">
          <div className={styles.sectionIntro}>
            <div>
              <h2 id="neighborhood-metrics-title">Chi tiết hiệu suất theo từng Phường / Xã</h2>
              <p className={styles.summarySubtitle}>
                Tỷ lệ phản ánh đã nghiệm thu trên tổng số phản ánh tiếp nhận tại từng địa bàn Đồng Nai
              </p>
            </div>
          </div>

          <div className={styles.summaryGrid}>
            {(metrics?.byWard ?? []).map((w) => {
              const rate =
                w.resolvedRate ??
                (w.total > 0 ? Math.round((w.resolved / w.total) * 100) : 0);
              return (
                <article key={w.wardPublicId || w.name} className={styles.summaryCard}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="mt-0.5 inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[var(--tint)] text-[var(--blue)] shrink-0">
                        <MapPin className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3>{w.name}</h3>
                        <p className="!mt-0.5 text-xs text-[var(--muted)]">
                          {w.total > 0
                            ? `Đang xử lý: ${w.pending ?? Math.max(0, w.total - w.resolved)} · Quá hạn: ${w.overdue ?? 0}`
                            : "Chưa phát sinh sự cố"}
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[var(--tint)] text-[var(--blue)] font-mono font-bold text-xs shrink-0">
                      {rate}%
                    </span>
                  </div>

                  <div className={`${styles.metricTrack} mt-3`} aria-hidden="true">
                    <span style={{ width: `${rate}%` }} />
                  </div>

                  <p className={styles.summaryAverage}>
                    Đã hoàn thành <strong>{w.resolved}</strong> / {w.total} phản ánh
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
