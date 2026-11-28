"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { MapPin, Navigation, Search, X } from "lucide-react";
import { mapPublicIssueToIncident } from "@/lib/api/issue.adapter";
import { collectAllPages } from "@/lib/api/pagination";
import { calculateDistanceMeters, getIncidentSlaStatus } from "@/lib/incident-store";
import { DONG_NAI_CENTER, TRAN_BIEN_CENTER } from "@/lib/incidents-data";
import { isPublicIncident } from "@/lib/public-incidents";
import {
  dashboardService,
  type DashboardMetricsDto,
  type DashboardWardMetricDto,
} from "@/services/dashboard.service";
import { issuesService } from "@/services/issues.service";
import { masterDataService, type WardDto } from "@/services/master-data.service";
import type { Incident } from "@/types/incident";
import homeStyles from "../home.module.css";
import styles from "./nearby-reports.module.css";

const NEARBY_RADIUS_METERS = 10000; // 10km

type StatusFilter = "all" | "waiting" | "in_progress" | "resolved" | "overdue";

const numberFmt = new Intl.NumberFormat("vi-VN");

const NearbyMap = dynamic(
  () => import("@/components/map/IncidentMap").then(({ IncidentMap }) => IncidentMap),
  { ssr: false, loading: () => <p className={homeStyles.mapLoading}>Đang tải bản đồ…</p> },
);

function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/g, "d")
    .trim();
}

function isTranBienWard(ward: Pick<WardDto, "code" | "name">): boolean {
  return (
    ward.code === "DN-TRAN-BIEN" ||
    normalizeSearch(ward.name) === "phuong tran bien"
  );
}

export default function NearbyReportsPage() {
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [selectedWardId, setSelectedWardId] = useState<string>("");
  const [wardFocusNonce, setWardFocusNonce] = useState(0);
  const [wardQuery, setWardQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const hasAutoSelectedWardRef = useRef(false);
  const userInteractedRef = useRef(false);

  const [wards, setWards] = useState<WardDto[]>([]);
  const [metrics, setMetrics] = useState<DashboardMetricsDto | null>(null);
  const [incidents, setIncidents] = useState<Incident[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const origin = location ?? DONG_NAI_CENTER;

  useEffect(() => {
    let active = true;
    async function loadReferenceData() {
      const [wardsRes, dashRes] = await Promise.all([
        masterDataService.getWards({ includeBoundary: true }),
        dashboardService.getPublicDashboard(),
      ]);
      if (!active) return;
      if (wardsRes.success) {
        setWards(wardsRes.data);
        if (!hasAutoSelectedWardRef.current && !userInteractedRef.current) {
          hasAutoSelectedWardRef.current = true;
          const tranBien = wardsRes.data.find(isTranBienWard);
          if (tranBien) {
            setSelectedWardId(tranBien.publicId);
          }
        }
      }
      if (dashRes.success) {
        setMetrics(dashRes.data);
      }
    }
    void loadReferenceData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadIssues() {
      const res = location
        ? await issuesService.getNearby({
            lat: location.lat,
            lng: location.lng,
            radiusMeters: NEARBY_RADIUS_METERS,
            limit: 100,
          })
        : await collectAllPages((page) => issuesService.list({ page, limit: 100 }));

      if (!active) return;
      if (res.success) {
        setIncidents(res.data.map(mapPublicIssueToIncident));
        setLoadError(null);
      } else {
        setIncidents([]);
        setLoadError(res.error.message);
      }
    }
    void loadIssues();
    return () => {
      active = false;
    };
  }, [location]);

  const selectedWardObj = useMemo(
    () => wards.find((w) => w.publicId === selectedWardId) ?? null,
    [wards, selectedWardId],
  );

  const publicIncidents = useMemo(
    () => (incidents ?? []).filter((item) => isPublicIncident(item)),
    [incidents],
  );

  const filteredItems = useMemo(() => {
    let base = publicIncidents;

    if (selectedWardObj) {
      const targetName = selectedWardObj.name.trim().toLowerCase();
      base = base.filter(
        (item) =>
          item.wardPublicId === selectedWardObj.publicId ||
          item.neighborhood.trim().toLowerCase() === targetName,
      );
    }

    if (statusFilter === "waiting") {
      base = base.filter((item) => item.status === "new" || item.status === "verifying");
    } else if (statusFilter === "in_progress") {
      base = base.filter((item) => item.status === "in_progress");
    } else if (statusFilter === "resolved") {
      base = base.filter((item) => item.status === "resolved");
    } else if (statusFilter === "overdue") {
      base = base.filter(
        (item) => item.status !== "resolved" && getIncidentSlaStatus(item).isOverdue,
      );
    }

    if (location) {
      base = base
        .filter(
          (item) =>
            Number.isFinite(item.lat) &&
            Number.isFinite(item.lng) &&
            calculateDistanceMeters(location.lat, location.lng, item.lat, item.lng) <=
              NEARBY_RADIUS_METERS,
        )
        .sort(
          (a, b) =>
            calculateDistanceMeters(location.lat, location.lng, a.lat, a.lng) -
            calculateDistanceMeters(location.lat, location.lng, b.lat, b.lng),
        );
    }

    return base;
  }, [publicIncidents, selectedWardObj, statusFilter, location]);

  // Province-wide status KPI totals from /dashboard/public + live in-progress breakdown
  const kpiTotals = useMemo(() => {
    const liveInProgress = publicIncidents.filter((i) => i.status === "in_progress").length;
    const liveResolved = publicIncidents.filter((i) => i.status === "resolved").length;
    const liveOverdue = publicIncidents.filter(
      (i) => i.status !== "resolved" && getIncidentSlaStatus(i).isOverdue,
    ).length;

    const totalPending = metrics?.pendingCount ?? liveInProgress;
    const waiting = Math.max(totalPending - liveInProgress, 0);
    const inProgress = liveInProgress;
    const resolved = metrics?.resolvedCount ?? liveResolved;
    const overdue = metrics?.overdueCount ?? liveOverdue;

    return { waiting, inProgress, resolved, overdue };
  }, [metrics, publicIncidents]);

  // Lookup live in_progress + overdue counts per ward from fetched issues
  const wardLiveStats = useMemo(() => {
    const byId = new Map<string, { inProgress: number; resolved: number; overdue: number }>();
    const byName = new Map<string, { inProgress: number; resolved: number; overdue: number }>();

    for (const item of publicIncidents) {
      const targetId = item.wardPublicId ?? "";
      const targetName = item.neighborhood.trim().toLowerCase();
      const apply = (
        map: Map<string, { inProgress: number; resolved: number; overdue: number }>,
        key: string,
      ) => {
        if (!key) return;
        const curr = map.get(key) ?? { inProgress: 0, resolved: 0, overdue: 0 };
        if (item.status === "in_progress") curr.inProgress += 1;
        if (item.status === "resolved") curr.resolved += 1;
        if (item.status !== "resolved" && getIncidentSlaStatus(item).isOverdue) {
          curr.overdue += 1;
        }
        map.set(key, curr);
      };
      apply(byId, targetId);
      apply(byName, targetName);
    }
    return { byId, byName };
  }, [publicIncidents]);

  const wardDashboardLookup = useMemo(() => {
    const byId = new Map<string, DashboardWardMetricDto>();
    const byName = new Map<string, DashboardWardMetricDto>();
    for (const item of metrics?.byWard ?? []) {
      if (item.wardPublicId) byId.set(item.wardPublicId, item);
      if (item.name) byName.set(item.name.trim().toLowerCase(), item);
    }
    return { byId, byName };
  }, [metrics?.byWard]);

  const wardRows = useMemo(() => {
    const query = normalizeSearch(wardQuery);
    return wards
      .map((ward) => {
        const nameKey = ward.name.trim().toLowerCase();
        const dash =
          wardDashboardLookup.byId.get(ward.publicId) ??
          wardDashboardLookup.byName.get(nameKey);
        const live =
          wardLiveStats.byId.get(ward.publicId) ??
          wardLiveStats.byName.get(nameKey);

        const resolved = dash?.resolved ?? live?.resolved ?? 0;
        const inProgress = live?.inProgress ?? 0;
        const pendingAll = dash?.pending ?? inProgress;
        const waiting = Math.max(pendingAll - inProgress, 0);
        const overdue = dash?.overdue ?? live?.overdue ?? 0;
        const total = dash?.total ?? resolved + pendingAll;

        return {
          ward,
          total,
          waiting,
          inProgress,
          resolved,
          overdue,
        };
      })
      .filter(({ ward }) => {
        if (!query) return true;
        return (
          normalizeSearch(ward.name).includes(query) ||
          normalizeSearch(ward.code).includes(query)
        );
      })
      .sort((a, b) => {
        if (!query) {
          const aIsTranBien = isTranBienWard(a.ward);
          const bIsTranBien = isTranBienWard(b.ward);
          if (aIsTranBien !== bIsTranBien) return aIsTranBien ? -1 : 1;
        }
        if (b.total !== a.total) return b.total - a.total;
        if (b.inProgress + b.waiting !== a.inProgress + a.waiting) {
          return b.inProgress + b.waiting - (a.inProgress + a.waiting);
        }
        return a.ward.name.localeCompare(b.ward.name, "vi", { numeric: true });
      });
  }, [wards, wardDashboardLookup, wardLiveStats, wardQuery]);

  const viewport = useMemo(() => {
    if (location) return { ...location, zoom: 13 };
    if (selectedWardObj) {
      return {
        lat: selectedWardObj.centerLat,
        lng: selectedWardObj.centerLng,
        zoom: selectedWardObj.defaultZoom || 14,
      };
    }
    if (!hasAutoSelectedWardRef.current && !userInteractedRef.current) {
      return TRAN_BIEN_CENTER;
    }
    return undefined;
  }, [location, selectedWardObj]);

  function handleSelectWard(wardId: string) {
    userInteractedRef.current = true;
    setLocation(null);
    setSelectedWardId((prev) => (prev === wardId ? "" : wardId));
    setWardFocusNonce((n) => n + 1);
  }

  function handleLocateMe() {
    userInteractedRef.current = true;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocation(DONG_NAI_CENTER);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setSelectedWardId("");
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setLocating(false);
        setSelectedWardId("");
        setLocation(DONG_NAI_CENTER);
      },
      { enableHighAccuracy: true, timeout: 6000 },
    );
  }

  const toggleStatusFilter = (next: StatusFilter) => {
    setStatusFilter((prev) => (prev === next ? "all" : next));
  };

  return (
    <div className={homeStyles.home}>
      <main className={`${homeStyles.container} ${styles.pageShell}`}>
        <header className={styles.pageHeader}>
          <div>
            <h1>Bản đồ phản ánh theo khu vực</h1>
            <p>
              {incidents === null
                ? "Đang tải dữ liệu bản đồ toàn tỉnh Đồng Nai…"
                : location
                  ? `Đang hiển thị ${filteredItems.length} điểm phản ánh trong bán kính 10 km quanh bạn.`
                  : selectedWardObj
                    ? `${selectedWardObj.name} · Đang hiển thị ${filteredItems.length} điểm phản ánh trên bản đồ.`
                    : `Tỉnh Đồng Nai (${wards.length || 95} phường/xã) · Đang hiển thị ${filteredItems.length} điểm phản ánh công khai.`}
            </p>
          </div>
          <div className={styles.headerControls}>
            <button
              type="button"
              className={`${homeStyles.areaPill} ${homeStyles.locatePill} ${location ? homeStyles.areaPillActive : ""}`}
              onClick={location ? () => setLocation(null) : handleLocateMe}
              disabled={locating}
            >
              <Navigation size={14} aria-hidden="true" />
              {locating
                ? "Đang định vị…"
                : location
                  ? "Đang bật Gần tôi 10km (Tắt)"
                  : "Gần tôi (10km)"}
            </button>
          </div>
        </header>

        {loadError && (
          <p className={homeStyles.distanceNote} role="alert">
            Không thể tải dữ liệu bản đồ: {loadError}
          </p>
        )}

        {/* Top 4 Status Summary KPI Cards */}
        <section className={styles.kpiStrip} aria-label="Thống kê trạng thái toàn tỉnh">
          <button
            type="button"
            data-tone="waiting"
            className={`${styles.kpiCard} ${statusFilter === "waiting" ? styles.kpiCardActive : ""}`}
            onClick={() => toggleStatusFilter("waiting")}
            aria-pressed={statusFilter === "waiting"}
          >
            <span className={styles.kpiLabel}>Chờ xử lý</span>
            <strong className={styles.kpiValue}>{numberFmt.format(kpiTotals.waiting)}</strong>
          </button>

          <button
            type="button"
            data-tone="in_progress"
            className={`${styles.kpiCard} ${statusFilter === "in_progress" ? styles.kpiCardActive : ""}`}
            onClick={() => toggleStatusFilter("in_progress")}
            aria-pressed={statusFilter === "in_progress"}
          >
            <span className={styles.kpiLabel}>Đang xử lý</span>
            <strong className={styles.kpiValue}>{numberFmt.format(kpiTotals.inProgress)}</strong>
          </button>

          <button
            type="button"
            data-tone="resolved"
            className={`${styles.kpiCard} ${statusFilter === "resolved" ? styles.kpiCardActive : ""}`}
            onClick={() => toggleStatusFilter("resolved")}
            aria-pressed={statusFilter === "resolved"}
          >
            <span className={styles.kpiLabel}>Đã xử lý</span>
            <strong className={styles.kpiValue}>{numberFmt.format(kpiTotals.resolved)}</strong>
          </button>

          <button
            type="button"
            data-tone="overdue"
            className={`${styles.kpiCard} ${statusFilter === "overdue" ? styles.kpiCardActive : ""}`}
            onClick={() => toggleStatusFilter("overdue")}
            aria-pressed={statusFilter === "overdue"}
          >
            <span className={styles.kpiLabel}>Quá hạn SLA</span>
            <strong className={styles.kpiValue}>{numberFmt.format(kpiTotals.overdue)}</strong>
          </button>
        </section>

        {/* Split Layout: Left Ward Sidebar + Right Interactive Map */}
        <div className={styles.workspace}>
          <aside className={styles.sidebarPanel} aria-label="Danh sách phường, xã tỉnh Đồng Nai">
            <div className={styles.sidebarHeader}>
              <div className={styles.searchWrap}>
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
                    className={styles.clearBtn}
                    onClick={() => setWardQuery("")}
                    aria-label="Xóa tìm kiếm phường/xã"
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className={styles.legendRow} role="group" aria-label="Lọc theo trạng thái">
                {(
                  [
                    { key: "waiting", label: "Chờ xử lý", dotClass: styles.dotWaiting },
                    { key: "in_progress", label: "Đang xử lý", dotClass: styles.dotProgress },
                    { key: "resolved", label: "Đã xử lý", dotClass: styles.dotResolved },
                    { key: "overdue", label: "Quá hạn", dotClass: styles.dotOverdue },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    className={`${styles.legendPill} ${statusFilter === item.key ? styles.legendPillActive : ""}`}
                    onClick={() => toggleStatusFilter(item.key)}
                    aria-pressed={statusFilter === item.key}
                  >
                    <span className={`${styles.statusDot} ${item.dotClass}`} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>

              <div className={styles.activeChipRow}>
                {selectedWardObj ? (
                  <button
                    type="button"
                    className={styles.selectedWardChip}
                    onClick={() => {
                      userInteractedRef.current = true;
                      setSelectedWardId("");
                      setWardFocusNonce((n) => n + 1);
                    }}
                    title="Bỏ lọc phường/xã"
                  >
                    <span>{selectedWardObj.name}</span>
                    <X size={13} aria-hidden="true" />
                  </button>
                ) : (
                  <span className={styles.wardCountLabel}>Tất cả khu vực</span>
                )}
                <span className={styles.wardCountLabel}>
                  {numberFmt.format(wardRows.length)} phường, xã
                </span>
              </div>
            </div>

            <div className={styles.wardList}>
              {wardRows.length === 0 ? (
                <p className={styles.emptyState}>
                  Không tìm thấy phường/xã phù hợp với từ khóa &ldquo;{wardQuery}&rdquo;.
                </p>
              ) : (
                wardRows.map(({ ward, total, waiting, inProgress, resolved, overdue }) => {
                  const isActive = selectedWardId === ward.publicId;
                  const activeProgress = Math.max(inProgress - overdue, 0);
                  const denom = Math.max(waiting + activeProgress + resolved + overdue, 1);

                  return (
                    <button
                      key={ward.publicId}
                      type="button"
                      className={`${styles.wardCard} ${isActive ? styles.wardCardActive : ""}`}
                      onClick={() => handleSelectWard(ward.publicId)}
                      aria-pressed={isActive}
                    >
                      <div className={styles.wardCardTop}>
                        <span className={styles.wardPinBadge} aria-hidden="true">
                          <MapPin size={16} />
                        </span>
                        <div className={styles.wardTitleBlock}>
                          <strong>{ward.name}</strong>
                          <span>{numberFmt.format(total)} phản ánh</span>
                        </div>
                      </div>

                      <div className={styles.stackedBar} aria-hidden="true">
                        {total > 0 && (
                          <>
                            {waiting > 0 && (
                              <span
                                className={styles.barSegment}
                                style={{
                                  width: `${(waiting / denom) * 100}%`,
                                  backgroundColor: "#64748B",
                                }}
                              />
                            )}
                            {activeProgress > 0 && (
                              <span
                                className={styles.barSegment}
                                style={{
                                  width: `${(activeProgress / denom) * 100}%`,
                                  backgroundColor: "#D97706",
                                }}
                              />
                            )}
                            {resolved > 0 && (
                              <span
                                className={styles.barSegment}
                                style={{
                                  width: `${(resolved / denom) * 100}%`,
                                  backgroundColor: "#0D9488",
                                }}
                              />
                            )}
                            {overdue > 0 && (
                              <span
                                className={styles.barSegment}
                                style={{
                                  width: `${(overdue / denom) * 100}%`,
                                  backgroundColor: "#DC2626",
                                }}
                              />
                            )}
                          </>
                        )}
                      </div>

                      <div className={styles.wardStatsGrid}>
                        <div className={styles.wardStatItem}>
                          <span className={styles.wardStatLabel}>
                            <span className={`${styles.statusDot} ${styles.dotWaiting}`} />
                            Chờ xử lý
                          </span>
                          <span className={styles.wardStatCount}>{numberFmt.format(waiting)}</span>
                        </div>
                        <div className={styles.wardStatItem}>
                          <span className={styles.wardStatLabel}>
                            <span className={`${styles.statusDot} ${styles.dotProgress}`} />
                            Đang xử lý
                          </span>
                          <span className={styles.wardStatCount}>{numberFmt.format(inProgress)}</span>
                        </div>
                        <div className={styles.wardStatItem}>
                          <span className={styles.wardStatLabel}>
                            <span className={`${styles.statusDot} ${styles.dotResolved}`} />
                            Đã xử lý
                          </span>
                          <span className={styles.wardStatCount}>{numberFmt.format(resolved)}</span>
                        </div>
                        <div className={styles.wardStatItem}>
                          <span className={styles.wardStatLabel}>
                            <span className={`${styles.statusDot} ${styles.dotOverdue}`} />
                            Quá hạn
                          </span>
                          <span className={styles.wardStatCount}>{numberFmt.format(overdue)}</span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          <section className={styles.mapColumn} aria-label="Bản đồ điểm phản ánh">
            <NearbyMap
              items={filteredItems}
              wards={wards}
              selectedWardId={selectedWardId || "all"}
              onSelectedWardChange={(wardId) => {
                userInteractedRef.current = true;
                setLocation(null);
                setSelectedWardId(wardId === "all" ? "" : wardId);
                setWardFocusNonce((n) => n + 1);
              }}
              wardFocusNonce={wardFocusNonce}
              viewport={viewport}
              onLocationFound={(point) => {
                userInteractedRef.current = true;
                setSelectedWardId("");
                setLocation(point);
              }}
              distanceOrigin={origin}
            />
          </section>
        </div>

        <p className={homeStyles.distanceNote}>
          {incidents === null
            ? "Đang tải điểm phản ánh quanh khu vực…"
            : `Khoảng cách đường chim bay tính từ ${location ? "vị trí hiện tại của bạn (trong 10 km)" : "trung tâm tỉnh Đồng Nai"} khi chuyển sang chế độ Danh sách.`}
        </p>
      </main>
    </div>
  );
}
