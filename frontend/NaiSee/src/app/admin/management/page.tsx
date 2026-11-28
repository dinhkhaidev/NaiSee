"use client";

import React, { useContext, useMemo, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  BarChart3,
  History,
  Settings,
  Shield,
  RotateCcw,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from "lucide-react";
import {
  formatOfficerAuditLog,
  CATEGORY_LABELS,
  getIncidentSlaStatus,
} from "@/lib/incident-store";
import { ALL_DONG_NAI, getDongNaiLocality, incidentLocalityId } from "@/lib/dong-nai-localities";
import { OfficerArea, useOfficerContext, useOfficerIncidents } from "../OfficerArea";
import { useAuth } from "@/lib/auth-context";
import portal from "@/app/home.module.css";
import styles from "../admin.module.css";

type ManagementTab = "analytics" | "audit" | "settings";

function AdminManagementContent() {
  const searchParams = useSearchParams();
  const { role } = useAuth();
  const { wards, refresh } = useOfficerContext();
  const initialTab = (searchParams?.get("tab") as ManagementTab) || "analytics";

  const [activeTab, setActiveTab] = useState<ManagementTab>(initialTab);
  const incidents = useOfficerIncidents() ?? [];
  const citywide = useContext(OfficerArea) === ALL_DONG_NAI;
  const [auditSearch, setAuditSearch] = useState("");
  const [refreshDone, setRefreshDone] = useState(false);

  const allAuditLogs = useMemo(() => {
    const logs = incidents.flatMap((inc) =>
      inc.auditLogs.map((log) => ({
        ...log,
        incidentCode: inc.code,
        incidentTitle: inc.title,
      })),
    );
    logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    if (!auditSearch.trim()) return logs;
    const q = auditSearch.toLowerCase();
    return logs.filter(
      (l) =>
        l.incidentCode.toLowerCase().includes(q) ||
        l.actorName.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q),
    );
  }, [incidents, auditSearch]);

  const byNeighborhood = useMemo(() => {
    const map: Record<string, { total: number; resolved: number }> = {};
    for (const inc of incidents) {
      const wardName = inc.wardPublicId
        ? wards.find((w) => w.publicId === inc.wardPublicId)?.name
        : undefined;
      const key = citywide
        ? wardName || inc.neighborhood || getDongNaiLocality(incidentLocalityId(inc))?.label || "Chưa xác định địa bàn"
        : inc.neighborhood || "Chưa rõ khu vực";
      if (!map[key]) map[key] = { total: 0, resolved: 0 };
      map[key].total += 1;
      if (inc.status === "resolved") map[key].resolved += 1;
    }
    return Object.entries(map);
  }, [incidents, citywide, wards]);

  const byCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const inc of incidents) {
      map[inc.category] = (map[inc.category] || 0) + 1;
    }
    return Object.entries(map);
  }, [incidents]);

  const resolvedCount = incidents.filter((i) => i.status === "resolved").length;
  const overdueCount = incidents.filter((i) => i.status !== "resolved" && getIncidentSlaStatus(i).isOverdue).length;

  return (
    <div className={`${styles.dashboard} space-y-5`}>
      <header className={styles.pageHeader}>
        <h1>Quản trị &amp; Báo cáo</h1>
      </header>

      <section className={portal.localPanel} style={{ padding: "10px 14px" }} aria-label="Phân mục quản trị">
        <div className={portal.areaPills} style={{ margin: 0 }}>
          <button
            type="button"
            className={`${portal.areaPill} ${activeTab === "analytics" ? portal.areaPillActive : ""}`}
            onClick={() => setActiveTab("analytics")}
          >
            <BarChart3 size={15} aria-hidden="true" style={{ display: "inline", marginRight: "6px" }} />
            Báo cáo &amp; Thống kê
          </button>
          <button
            type="button"
            className={`${portal.areaPill} ${activeTab === "audit" ? portal.areaPillActive : ""}`}
            onClick={() => setActiveTab("audit")}
          >
            <History size={15} aria-hidden="true" style={{ display: "inline", marginRight: "6px" }} />
            Nhật ký Audit ({allAuditLogs.length})
          </button>
          <button
            type="button"
            className={`${portal.areaPill} ${activeTab === "settings" ? portal.areaPillActive : ""}`}
            onClick={() => setActiveTab("settings")}
          >
            <Settings size={15} aria-hidden="true" style={{ display: "inline", marginRight: "6px" }} />
            Cấu hình &amp; Dữ liệu
          </button>
        </div>
      </section>

      {activeTab === "analytics" && (
        <div className="space-y-4">
          <section className={portal.localPanel}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className={portal.kpiTile} data-tone="info">
                <span className={portal.kpiIcon}>
                  <BarChart3 size={18} />
                </span>
                <div>
                  <strong>{incidents.length}</strong>
                  <span>Tổng phản ánh ghi nhận</span>
                </div>
              </div>
              <div className={portal.kpiTile} data-tone="success">
                <span className={portal.kpiIcon}>
                  <CheckCircle2 size={18} />
                </span>
                <div>
                  <strong>{resolvedCount}</strong>
                  <span>Đã xử lý</span>
                </div>
              </div>
              <div className={portal.kpiTile}>
                <span className={portal.kpiIcon} style={{ color: overdueCount > 0 ? "#DC2626" : undefined }}>
                  <AlertTriangle size={18} />
                </span>
                <div>
                  <strong style={{ color: overdueCount > 0 ? "#DC2626" : undefined }}>{overdueCount}</strong>
                  <span>Hồ sơ đang quá hạn xử lý</span>
                </div>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            <section className={portal.localPanel} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="!mb-0">{citywide ? "Phân bố theo phường, xã" : "Phân bố theo khu vực"}</h2>
                <span className="text-xs font-semibold text-[var(--muted)]">
                  {byNeighborhood.length} khu vực
                </span>
              </div>
              <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
                {byNeighborhood.map(([name, stat]) => {
                  const pct = Math.round((stat.resolved / (stat.total || 1)) * 100);
                  return (
                    <div key={name} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span>{name}</span>
                        <span className="text-[var(--muted)]">
                          {stat.resolved}/{stat.total} đã xong ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--tint)] overflow-hidden">
                        <div className="h-full bg-[var(--blue)] rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className={portal.localPanel} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <h2 className="!mb-0">Phân bố theo Lĩnh vực</h2>
              {(() => {
                const categoryColors: Record<string, string> = {
                  streetlight: "#0077B6",
                  flooding: "#00B4D8",
                  waste: "#D97706",
                  road: "#0D9488",
                  other: "#64748B",
                };
                const totalCat = byCategory.reduce((sum, [, c]) => sum + c, 0) || 1;
                const radius = 54;
                const circumference = 2 * Math.PI * radius;
                const segments = byCategory.reduce<
                  { cat: string; label: string; value: number; color: string; dash: number; offset: number }[]
                >((acc, [cat, count]) => {
                  const prevTotal = acc.reduce((s, item) => s + item.value, 0);
                  const pct = count / totalCat;
                  acc.push({
                    cat,
                    label: CATEGORY_LABELS[cat as keyof typeof CATEGORY_LABELS] || cat,
                    value: count,
                    color: categoryColors[cat] || "#0077B6",
                    dash: pct * circumference,
                    offset: -(prevTotal / totalCat) * circumference,
                  });
                  return acc;
                }, []);

                return (
                  <div className={`${portal.pieChartLayout} my-auto`}>
                    <div className={portal.pieWrap}>
                      <svg
                        viewBox="0 0 140 140"
                        className={portal.pieSvg}
                        role="img"
                        aria-label="Biểu đồ phân bố phản ánh theo lĩnh vực"
                      >
                        <circle
                          cx="70"
                          cy="70"
                          r={radius}
                          fill="none"
                          stroke="var(--tint)"
                          strokeWidth="20"
                        />
                        {segments.map((seg) => (
                          <circle
                            key={seg.cat}
                            cx="70"
                            cy="70"
                            r={radius}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth="20"
                            strokeDasharray={`${seg.dash} ${circumference}`}
                            strokeDashoffset={seg.offset}
                            transform="rotate(-90 70 70)"
                          />
                        ))}
                      </svg>
                      <div className={portal.pieCenter}>
                        <strong>{byCategory.reduce((sum, [, c]) => sum + c, 0)}</strong>
                        <span>hồ sơ</span>
                      </div>
                    </div>

                    <ul className={portal.pieLegend}>
                      {segments.map((seg) => {
                        const pct = Math.round((seg.value / totalCat) * 100);
                        return (
                          <li key={seg.cat}>
                            <span
                              className={portal.legendDot}
                              style={{ background: seg.color }}
                              aria-hidden="true"
                            />
                            <span className={portal.legendLabel}>{seg.label}</span>
                            <strong className={portal.legendValue}>
                              {seg.value} <small>({pct}%)</small>
                            </strong>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })()}
            </section>
          </div>
        </div>
      )}

      {activeTab === "audit" && (
        <section className={portal.localPanel} style={{ display: "grid", gap: "12px" }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2>Nhật ký kiểm toán (Audit Log)</h2>
              <p className="text-xs text-[var(--muted)]">
                Bảo toàn toàn bộ lịch sử chuyển trạng thái, tác nhân thực hiện và thời điểm.
              </p>
            </div>
            <input
              type="search"
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              placeholder="Tìm mã hồ sơ, người thực hiện..."
              className="px-3 py-2 text-xs rounded-md border border-[var(--line)] bg-[var(--surface)] min-w-[240px]"
            />
          </div>

          <div className="space-y-2 max-h-[540px] overflow-y-auto">
            {allAuditLogs.slice(0, 60).map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={portal.lookupCodeBadge}>{log.incidentCode}</span>
                    <strong className="text-[var(--text)]">{formatOfficerAuditLog(log).action}</strong>
                  </div>
                  <p className="text-[var(--muted)]">{formatOfficerAuditLog(log).details}</p>
                  <p className="text-[11px] text-[var(--blue)]">
                    Tác nhân: {log.actorName} ({log.actorRole})
                  </p>
                </div>
                <time className="text-[11px] text-[var(--muted)] shrink-0 flex items-center gap-1">
                  <Clock size={12} aria-hidden="true" />
                  {new Date(log.timestamp).toLocaleString("vi-VN")}
                </time>
              </div>
            ))}
          </div>
        </section>
      )}

      {activeTab === "settings" && (
        <section className={portal.localPanel} style={{ display: "grid", gap: "14px" }}>
          <div className="flex items-center gap-2">
            <Shield size={18} className="text-[var(--blue)]" aria-hidden="true" />
            <h2>Cấu hình quyền &amp; Dữ liệu vận hành</h2>
          </div>

          <p className="text-sm text-[var(--muted)]">
            Vai trò hiện tại:{" "}
            <strong>{role === "admin" ? "Chủ tịch UBND Phường (Quản trị viên)" : "Cán bộ Đô thị"}</strong>.
            Mọi dữ liệu điều phối, phân công đơn vị và nhật ký Audit được đồng bộ trực tiếp với máy chủ `naisee_backend`.
          </p>

          <div className="p-4 rounded-lg border border-[var(--line)] bg-[var(--tint)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <strong className="text-sm block">Đồng bộ lại dữ liệu từ máy chủ</strong>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Tải lại danh sách hồ sơ, đơn vị chuyên môn, phường/xã và tình nguyện viên mới nhất.
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await refresh();
                setRefreshDone(true);
                setTimeout(() => setRefreshDone(false), 3000);
              }}
              className={portal.secondary}
              style={{ shrink: 0 } as React.CSSProperties}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>Làm mới dữ liệu</span>
            </button>
          </div>

          {refreshDone && (
            <p className="text-xs font-semibold text-[#0D9488]" role="status">
              ✓ Đã cập nhật dữ liệu mới nhất từ hệ thống.
            </p>
          )}
        </section>
      )}
    </div>
  );
}

export default function AdminManagementPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Đang tải dữ liệu quản trị…</div>}>
      <AdminManagementContent />
    </Suspense>
  );
}
