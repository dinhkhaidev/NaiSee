"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Inbox, MapPin, Search, X } from "lucide-react";
import portal from "@/app/home.module.css";
import nearbyStyles from "@/app/nearby-reports/nearby-reports.module.css";
import { ALL_DONG_NAI } from "@/lib/dong-nai-localities";
import type { WardDto } from "@/services/master-data.service";
import type { Incident } from "@/types/incident";
import styles from "../admin.module.css";
import { matchesOfficerWard, useOfficerContext, useOfficerMap } from "../OfficerArea";

const IncidentMap = dynamic(
  () => import("@/components/map/IncidentMap").then((mod) => mod.IncidentMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[640px] rounded-md bg-[var(--tint)] flex flex-col items-center justify-center gap-2">
        <MapPin className="w-7 h-7 text-[var(--blue)] opacity-75" />
        <span className="text-sm text-[var(--muted)]">Đang tải bản đồ hiện trường…</span>
      </div>
    ),
  },
);

type AdminMapStatusBucket = "waiting" | "in_progress" | "resolved" | "rejected";
type StatusFilter = "all" | AdminMapStatusBucket;

interface WardIssueStats {
  ward: WardDto;
  total: number;
  waiting: number;
  inProgress: number;
  resolved: number;
  rejected: number;
}

const STATUS_META: {
  key: AdminMapStatusBucket;
  label: string;
  tone: "waiting" | "in_progress" | "resolved" | "overdue";
  color: string;
}[] = [
  { key: "waiting", label: "Chờ xử lý", tone: "waiting", color: "#64748b" },
  { key: "in_progress", label: "Đang xử lý", tone: "in_progress", color: "#d97706" },
  { key: "resolved", label: "Đã xử lý", tone: "resolved", color: "#0d9488" },
  { key: "rejected", label: "Từ chối", tone: "overdue", color: "#dc2626" },
];

function classifyIssueStatus(item: Incident): AdminMapStatusBucket {
  if (item.stage === "not_accepted") return "rejected";
  if (item.status === "resolved") return "resolved";
  if (item.status === "in_progress" || item.status === "reopened") return "in_progress";
  return "waiting";
}

function emptyWardCounts() {
  return { waiting: 0, inProgress: 0, resolved: 0, rejected: 0 };
}

export default function AdminTacticalMapPage() {
  const { viewport, selectedWardId, selectedWard, areaLabel } = useOfficerMap();
  const { allIncidents, incidents, wards, setLocality } = useOfficerContext();

  const [wardQuery, setWardQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [wardFocusNonce, setWardFocusNonce] = useState(0);

  const provinceItems = useMemo(() => allIncidents ?? [], [allIncidents]);
  const areaItems = useMemo(() => incidents ?? [], [incidents]);

  const statusTotals = useMemo(() => {
    const base = selectedWardId === ALL_DONG_NAI ? provinceItems : areaItems;
    const summary = emptyWardCounts();
    for (const item of base) {
      const bucket = classifyIssueStatus(item);
      if (bucket === "waiting") summary.waiting += 1;
      else if (bucket === "in_progress") summary.inProgress += 1;
      else if (bucket === "resolved") summary.resolved += 1;
      else summary.rejected += 1;
    }
    return summary;
  }, [areaItems, provinceItems, selectedWardId]);

  const wardStats = useMemo<WardIssueStats[]>(() => {
    const countsByWard = new Map<string, ReturnType<typeof emptyWardCounts>>();
    for (const ward of wards) {
      countsByWard.set(ward.publicId, emptyWardCounts());
    }

    for (const item of provinceItems) {
      const matched = wards.find((ward) => matchesOfficerWard(item, ward));
      if (!matched) continue;
      const entry = countsByWard.get(matched.publicId);
      if (!entry) continue;
      const bucket = classifyIssueStatus(item);
      if (bucket === "waiting") entry.waiting += 1;
      else if (bucket === "in_progress") entry.inProgress += 1;
      else if (bucket === "resolved") entry.resolved += 1;
      else entry.rejected += 1;
    }

    return wards
      .map((ward) => {
        const entry = countsByWard.get(ward.publicId) ?? emptyWardCounts();
        const total = entry.waiting + entry.inProgress + entry.resolved + entry.rejected;
        return {
          ward,
          total,
          ...entry,
        };
      })
      .sort((a, b) => {
        if (b.total !== a.total) return b.total - a.total;
        return a.ward.name.localeCompare(b.ward.name, "vi");
      });
  }, [provinceItems, wards]);

  const filteredWardStats = useMemo(() => {
    const normalizedQuery = wardQuery.trim().toLowerCase();
    return wardStats.filter((entry) => {
      if (normalizedQuery && !entry.ward.name.toLowerCase().includes(normalizedQuery)) {
        return false;
      }
      if (statusFilter === "waiting") return entry.waiting > 0;
      if (statusFilter === "in_progress") return entry.inProgress > 0;
      if (statusFilter === "resolved") return entry.resolved > 0;
      if (statusFilter === "rejected") return entry.rejected > 0;
      return true;
    });
  }, [statusFilter, wardQuery, wardStats]);

  const mapItems = useMemo(() => {
    const base = selectedWardId === ALL_DONG_NAI ? provinceItems : areaItems;
    if (statusFilter === "all") return base;
    return base.filter((item) => classifyIssueStatus(item) === statusFilter);
  }, [areaItems, provinceItems, selectedWardId, statusFilter]);

  const handleSelectWard = (wardId: string) => {
    setLocality(wardId || ALL_DONG_NAI);
    setWardFocusNonce((prev) => prev + 1);
  };

  const kpiCards: {
    key: AdminMapStatusBucket;
    label: string;
    tone: "waiting" | "in_progress" | "resolved" | "overdue";
    value: number;
  }[] = [
    { key: "waiting", label: "Chờ xử lý", tone: "waiting", value: statusTotals.waiting },
    { key: "in_progress", label: "Đang xử lý", tone: "in_progress", value: statusTotals.inProgress },
    { key: "resolved", label: "Đã xử lý", tone: "resolved", value: statusTotals.resolved },
    { key: "rejected", label: "Từ chối", tone: "overdue", value: statusTotals.rejected },
  ];

  return (
    <div className={`${styles.dashboard} space-y-3 sm:space-y-4`}>
      <header className={styles.pageHeader}>
        <div>
          <h1>Bản đồ hiện trường · {areaLabel}</h1>
          <p className="text-xs text-[var(--muted)] mt-1">
            Chọn phường, xã bên trái hoặc bấm trực tiếp trên bản đồ để lọc và tập trung khu vực xử lý.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/reports"
            className={portal.primary}
            style={{ minHeight: "38px", padding: "6px 12px", fontSize: ".88em" }}
          >
            <Inbox size={15} aria-hidden="true" /> Trung tâm xử lý
          </Link>
        </div>
      </header>

      <section className={nearbyStyles.kpiStrip} aria-label="Thống kê trạng thái phản ánh">
        {kpiCards.map((card) => {
          const isActive = statusFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              data-tone={card.tone}
              aria-pressed={isActive}
              onClick={() => setStatusFilter((prev) => (prev === card.key ? "all" : card.key))}
              className={`${nearbyStyles.kpiCard} ${isActive ? nearbyStyles.kpiCardActive : ""}`}
            >
              <span className={nearbyStyles.kpiLabel}>{card.label}</span>
              <span className={nearbyStyles.kpiValue}>{card.value.toLocaleString("vi-VN")}</span>
            </button>
          );
        })}
      </section>

      <section className={nearbyStyles.workspace} aria-label="Phân bổ theo phường xã và bản đồ">
        <aside className={nearbyStyles.sidebarPanel} aria-label="Danh sách phường, xã và trạng thái">
          <div className={nearbyStyles.sidebarHeader}>
            <div className={nearbyStyles.searchWrap}>
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={wardQuery}
                onChange={(e) => setWardQuery(e.target.value)}
                placeholder="Tìm phường, xã..."
                aria-label="Tìm phường, xã"
              />
              {wardQuery && (
                <button
                  type="button"
                  className={nearbyStyles.clearBtn}
                  onClick={() => setWardQuery("")}
                  aria-label="Xóa tìm kiếm phường/xã"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className={nearbyStyles.legendRow}>
              {STATUS_META.map((item) => {
                const isActive = statusFilter === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setStatusFilter((prev) => (prev === item.key ? "all" : item.key))}
                    className={`${nearbyStyles.legendPill} ${isActive ? nearbyStyles.legendPillActive : ""}`}
                  >
                    <span
                      className={nearbyStyles.statusDot}
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className={nearbyStyles.activeChipRow}>
              {selectedWard ? (
                <button
                  type="button"
                  onClick={() => handleSelectWard(ALL_DONG_NAI)}
                  className={nearbyStyles.selectedWardChip}
                  title="Quay lại toàn tỉnh Đồng Nai"
                >
                  <span>{selectedWard.name}</span>
                  <X size={13} aria-hidden="true" />
                </button>
              ) : (
                <span className={nearbyStyles.wardCountLabel}>Toàn tỉnh Đồng Nai</span>
              )}
              <span className={nearbyStyles.wardCountLabel}>
                {filteredWardStats.length} phường, xã
              </span>
            </div>
          </div>

          <div className={nearbyStyles.wardList}>
            {filteredWardStats.length === 0 ? (
              <p className={nearbyStyles.emptyState}>
                Không có phường, xã phù hợp bộ lọc hiện tại.
              </p>
            ) : (
              filteredWardStats.map((entry) => {
                const isSelected = selectedWardId === entry.ward.publicId;
                const safeTotal = entry.total > 0 ? entry.total : 1;
                const segments: { key: AdminMapStatusBucket; count: number; color: string }[] = [
                  { key: "waiting", count: entry.waiting, color: "#64748b" },
                  { key: "in_progress", count: entry.inProgress, color: "#d97706" },
                  { key: "resolved", count: entry.resolved, color: "#0d9488" },
                  { key: "rejected", count: entry.rejected, color: "#dc2626" },
                ];

                return (
                  <button
                    key={entry.ward.publicId}
                    type="button"
                    onClick={() => handleSelectWard(entry.ward.publicId)}
                    aria-pressed={isSelected}
                    className={`${nearbyStyles.wardCard} ${isSelected ? nearbyStyles.wardCardActive : ""}`}
                  >
                    <div className={nearbyStyles.wardCardTop}>
                      <span className={nearbyStyles.wardPinBadge} aria-hidden="true">
                        <MapPin size={15} />
                      </span>
                      <div className={nearbyStyles.wardTitleBlock}>
                        <strong>{entry.ward.name}</strong>
                        <span>{entry.total.toLocaleString("vi-VN")} phản ánh</span>
                      </div>
                    </div>

                    <div className={nearbyStyles.stackedBar} aria-hidden="true">
                      {entry.total > 0 &&
                        segments.map(
                          (seg) =>
                            seg.count > 0 && (
                              <span
                                key={seg.key}
                                className={nearbyStyles.barSegment}
                                style={{
                                  width: `${(seg.count / safeTotal) * 100}%`,
                                  backgroundColor: seg.color,
                                }}
                              />
                            ),
                        )}
                    </div>

                    <div className={nearbyStyles.wardStatsGrid}>
                      <div className={nearbyStyles.wardStatItem}>
                        <span className={nearbyStyles.wardStatLabel}>
                          <span
                            className={nearbyStyles.statusDot}
                            style={{ backgroundColor: "#64748b" }}
                            aria-hidden="true"
                          />
                          Chờ xử lý
                        </span>
                        <span className={nearbyStyles.wardStatCount}>{entry.waiting}</span>
                      </div>
                      <div className={nearbyStyles.wardStatItem}>
                        <span className={nearbyStyles.wardStatLabel}>
                          <span
                            className={nearbyStyles.statusDot}
                            style={{ backgroundColor: "#d97706" }}
                            aria-hidden="true"
                          />
                          Đang xử lý
                        </span>
                        <span className={nearbyStyles.wardStatCount}>{entry.inProgress}</span>
                      </div>
                      <div className={nearbyStyles.wardStatItem}>
                        <span className={nearbyStyles.wardStatLabel}>
                          <span
                            className={nearbyStyles.statusDot}
                            style={{ backgroundColor: "#0d9488" }}
                            aria-hidden="true"
                          />
                          Đã xử lý
                        </span>
                        <span className={nearbyStyles.wardStatCount}>{entry.resolved}</span>
                      </div>
                      <div className={nearbyStyles.wardStatItem}>
                        <span className={nearbyStyles.wardStatLabel}>
                          <span
                            className={nearbyStyles.statusDot}
                            style={{ backgroundColor: "#dc2626" }}
                            aria-hidden="true"
                          />
                          Từ chối
                        </span>
                        <span className={nearbyStyles.wardStatCount}>{entry.rejected}</span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <div className={nearbyStyles.mapColumn}>
          <IncidentMap
            items={mapItems}
            viewport={viewport}
            wards={wards}
            selectedWardId={selectedWardId}
            onSelectedWardChange={handleSelectWard}
            wardFocusNonce={wardFocusNonce}
          />
        </div>
      </section>
    </div>
  );
}
