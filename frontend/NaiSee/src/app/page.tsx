"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Hourglass,
} from "lucide-react";
import { HomeMapPreview } from "@/components/map/HomeMapPreview";
import { PublicReportCard } from "@/components/reports/PublicReportCard";
import { HeroCenterFocusCarousel } from "@/components/landing/HeroCenterFocusCarousel";
import { LocalBulletin } from "@/components/landing/LocalBulletin";
import { mapPublicIssueToIncident } from "@/lib/api/issue.adapter";
import { DONG_NAI_CENTER } from "@/lib/incidents-data";
import { useAuth } from "@/lib/auth-context";
import { isPublicIncident } from "@/lib/public-incidents";
import {
  dashboardService,
  type DashboardMetricsDto,
} from "@/services/dashboard.service";
import { issuesService } from "@/services/issues.service";
import type { Incident } from "@/types/incident";
import styles from "./home.module.css";

const numberFormat = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 1,
});

//h

function DonutChart({
  segments,
  centerValue,
  centerLabel,
  ariaLabel,
}: {
  segments: { label: string; value: number; color: string }[];
  centerValue: string;
  centerLabel: string;
  ariaLabel: string;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [inView, setInView] = useState(false);

  const rawTotal = segments.reduce((sum, s) => sum + s.value, 0);
  const total = rawTotal || 1;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setInView(true);
      setProgress(1);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!inView || rawTotal <= 0) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setProgress(1);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();
    const DURATION = 1000;
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / DURATION);
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(eased);
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);

    return () => cancelAnimationFrame(rafId);
  }, [inView, rawTotal]);

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;

  const numericMatch = centerValue.match(/^(\d+)(.*)$/);
  const animatedCenterValue = numericMatch
    ? `${Math.round(Number(numericMatch[1]) * progress)}${numericMatch[2]}`
    : centerValue;

  return (
    <div ref={wrapRef} className={styles.pieChartLayout}>
      <div className={styles.pieWrap}>
        <svg
          viewBox="0 0 140 140"
          className={styles.pieSvg}
          role="img"
          aria-label={ariaLabel}
        >
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="var(--tint)"
            strokeWidth="20"
          />
          {segments.map((seg) => {
            const pct = seg.value / total;
            const dash = pct * circumference * progress;
            const offset = -accumulated * circumference * progress;
            accumulated += pct;
            return (
              <circle
                key={seg.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="20"
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                transform="rotate(-90 70 70)"
              />
            );
          })}
        </svg>
        <div className={styles.pieCenter}>
          <strong>{animatedCenterValue}</strong>
          <span>{centerLabel}</span>
        </div>
      </div>
      <ul className={styles.pieLegend}>
        {segments.map((seg) => {
          const pct = Math.round((seg.value / total) * 100);
          return (
            <li key={seg.label}>
              <span
                className={styles.legendDot}
                style={{ background: seg.color }}
                aria-hidden="true"
              />
              <span className={styles.legendLabel}>{seg.label}</span>
              <strong className={styles.legendValue}>
                {seg.value} <small>({pct}%)</small>
              </strong>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const CATEGORY_PALETTE = ["#0077B6", "#00B4D8", "#D97706", "#0D9488"];

function WardSummary({ metrics }: { metrics: DashboardMetricsDto | null }) {
  const total = metrics?.totalIssues ?? 0;
  const resolved = metrics?.resolvedCount ?? 0;
  const averageDaysSla = metrics?.avgResolutionDays ?? 0;
  const resolvedRate = total > 0 ? (resolved / total) * 100 : 0;
  const pendingCount = Math.max(0, total - resolved);

  const statusSegments = [
    { label: "Đã xử lý xong", value: resolved, color: "#0D9488" },
    { label: "Đang xử lý / Chờ", value: pendingCount, color: "#D97706" },
  ];

  const categorySegments =
    metrics && metrics.byCategory.length > 0
      ? metrics.byCategory.slice(0, 4).map((cat, index) => ({
          label: cat.name,
          value: cat.totalIssues,
          color: CATEGORY_PALETTE[index % CATEGORY_PALETTE.length],
        }))
      : [
          { label: "Đèn đường", value: 0, color: "#0077B6" },
          { label: "Ngập nước", value: 0, color: "#00B4D8" },
          { label: "Rác thải", value: 0, color: "#D97706" },
          { label: "Mặt đường", value: 0, color: "#0D9488" },
        ];

  return (
    <section
      className={`${styles.localPanel} ${styles.wardSummary}`}
      aria-labelledby="summary-title"
    >
      <div className={styles.sectionIntro}>
        <div>
          <h2 id="summary-title">NaiSee trong những con số</h2>
          <p className={styles.summarySubtitle}>
            Tỉnh Đồng Nai ({metrics?.byWard.length ?? 23} phường/xã) · Tổng hợp
            trực tiếp từ hệ thống xử lý
          </p>
        </div>
        <Link className={styles.more} href="/transparency">
          Cổng minh bạch <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>

      <div className={styles.summaryKpiRow}>
        <div className={styles.kpiTile}>
          <span className={styles.kpiIcon}>
            <FileText size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{total}</strong>
            <span>Tổng phản ánh</span>
          </div>
        </div>
        <div className={styles.kpiTile} data-tone="success">
          <span className={styles.kpiIcon}>
            <CheckCircle2 size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>
              {resolved} <small>({numberFormat.format(resolvedRate)}%)</small>
            </strong>
            <span>Đã xử lý xong</span>
          </div>
        </div>
        <div className={styles.kpiTile} data-tone="warning">
          <span className={styles.kpiIcon}>
            <Hourglass size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{pendingCount}</strong>
            <span>Đang xử lý / Chờ</span>
          </div>
        </div>
        <div className={styles.kpiTile} data-tone="info">
          <span className={styles.kpiIcon}>
            <Clock size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{numberFormat.format(averageDaysSla)} ngày</strong>
            <span>Xử lý trung bình</span>
          </div>
        </div>
      </div>

      <div className={styles.summaryGrid}>
        <article className={styles.summaryCard}>
          <h3>Tỷ lệ hoàn thành xử lý</h3>
          <DonutChart
            segments={statusSegments}
            centerValue={`${Math.round(resolvedRate)}%`}
            centerLabel="Hoàn thành"
            ariaLabel={`Biểu đồ tròn tỷ lệ hoàn thành: ${resolved} đã xử lý, ${pendingCount} đang xử lý`}
          />
        </article>
        <article className={styles.summaryCard}>
          <h3>Phân bố theo lĩnh vực</h3>
          <DonutChart
            segments={categorySegments}
            centerValue={`${total}`}
            centerLabel="Phản ánh"
            ariaLabel="Biểu đồ tròn phân bố phản ánh theo 4 lĩnh vực"
          />
        </article>
      </div>
    </section>
  );
}

export default function Home() {
  const { isLargeTextMode } = useAuth();
  const [referenceTime] = useState(() => Date.now());
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const reportsScrollRef = useRef<HTMLUListElement>(null);
  const [incidents, setIncidents] = useState<Incident[] | null>(null);
  const [metrics, setMetrics] = useState<DashboardMetricsDto | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadPublicIssues() {
      const [issuesRes, dashRes] = await Promise.all([
        issuesService.list({ page: 1, limit: 30 }),
        dashboardService.getPublicDashboard(),
      ]);
      if (!active) return;
      if (issuesRes.success) {
        setIncidents(issuesRes.data.map(mapPublicIssueToIncident));
        setLoadError(null);
      } else {
        setIncidents([]);
        setLoadError(issuesRes.error.message);
      }
      if (dashRes.success) {
        setMetrics(dashRes.data);
      }
    }
    void loadPublicIssues();
    return () => {
      active = false;
    };
  }, []);

  const latest = useMemo(
    () =>
      (incidents ?? [])
        .filter(isPublicIncident)
        .sort((first, second) =>
          second.createdAt.localeCompare(first.createdAt),
        ),
    [incidents],
  );
  const visibleReports = latest.slice(0, 12);
  const distanceOrigin = userLocation ?? DONG_NAI_CENTER;

  function scrollReports(direction: "prev" | "next") {
    const el = reportsScrollRef.current;
    if (!el) return;
    const step = Math.max(300, Math.round(el.clientWidth * 0.75));
    el.scrollBy({
      left: direction === "next" ? step : -step,
      behavior: "smooth",
    });
  }

  return (
    <div className={styles.home} data-large={isLargeTextMode}>
      <a className={styles.skip} href="#main">
        Đến nội dung chính
      </a>
      <main id="main" tabIndex={-1} className={styles.container}>
        <LocalBulletin />

        <HeroCenterFocusCarousel />

        <section
          id="phan-anh"
          className={`${styles.localPanel} ${styles.recentSection}`}
          aria-labelledby="recent-title"
        >
          <div className={styles.sectionIntro}>
            <div>
              <h2 id="recent-title">Phản ánh gần đây</h2>
              {visibleReports.length > 0 && (
                <p className={styles.distanceOrigin} role="status">
                  {userLocation
                    ? "Khoảng cách đường chim bay từ vị trí của bạn · Vuốt hoặc bấm mũi tên để xem thêm."
                    : "Khoảng cách đường chim bay từ trung tâm tỉnh Đồng Nai · Vuốt hoặc bấm mũi tên để xem thêm."}
                </p>
              )}
            </div>
            <div className={styles.recentHeaderActions}>
              <div
                className={styles.scrollButtons}
                aria-label="Điều hướng danh sách phản ánh"
              >
                <button
                  type="button"
                  onClick={() => scrollReports("prev")}
                  className={styles.scrollBtn}
                  aria-label="Xem các phản ánh trước"
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollReports("next")}
                  className={styles.scrollBtn}
                  aria-label="Xem các phản ánh tiếp theo"
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
              <Link className={styles.more} href="/reports">
                Xem tất cả <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <ul
            id="recent-list"
            ref={reportsScrollRef}
            className={`${styles.reports} ${styles.reportsScroll}`}
          >
            {visibleReports.map((incident) => (
              <PublicReportCard
                key={incident.id}
                incident={incident}
                now={referenceTime}
                distanceOrigin={distanceOrigin}
              />
            ))}
          </ul>
          {loadError && (
            <p className={styles.distanceOrigin} role="alert">
              Không thể tải dữ liệu từ máy chủ: {loadError}
            </p>
          )}
          {!loadError && latest.length === 0 && (
            <p className={styles.distanceOrigin}>
              {incidents
                ? "Chưa có phản ánh để hiển thị."
                : "Đang tải phản ánh…"}
            </p>
          )}
        </section>

        <HomeMapPreview
          incidents={latest}
          location={userLocation}
          onLocationChange={setUserLocation}
        />

        <WardSummary metrics={metrics} />
      </main>
    </div>
  );
}
