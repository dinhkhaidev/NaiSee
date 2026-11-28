"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Inbox,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Building2,
  MapPin,
  ArrowRight,
  ExternalLink,
  Hourglass,
  Eye,
  ShieldCheck,
  Camera,
  Users,
  MessageSquare,
  ChevronRight,
  CalendarClock,
} from "lucide-react";
import { getIncidentSlaStatus, CATEGORY_LABELS, getOfficerStageLabel } from "@/lib/incident-store";
import { useOfficerContext, useOfficerMap } from "./OfficerArea";
import portal from "@/app/home.module.css";
import styles from "./admin.module.css";
import { getOverviewWork, reportDrawerHref, type UpdateType } from "./overview-data";

const dateTime = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});
const updateIcons = {
  evidence: Camera,
  participation: Users,
  verification: ShieldCheck,
  overdueVerification: Clock,
  feedback: MessageSquare,
  dueToday: Hourglass,
  overdue: AlertTriangle,
} satisfies Record<UpdateType, typeof Camera>;

function durationLabel(milliseconds: number) {
  const minutes = Math.floor(milliseconds / 60_000);
  if (minutes < 1) return "dưới 1 phút";
  if (minutes < 60) return `${minutes} phút`;
  if (minutes < 1_440) return `${Math.floor(minutes / 60)} giờ`;
  return `${Math.floor(minutes / 1_440)} ngày`;
}

const DynamicAdminMap = dynamic(
  () => import("@/components/map/IncidentMap").then((mod) => mod.IncidentMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[400px] rounded-md bg-[var(--tint)] flex flex-col items-center justify-center gap-2">
        <MapPin className="w-7 h-7 text-[var(--blue)] opacity-75" />
        <span className="text-sm text-[var(--muted)]">Đang tải bản đồ…</span>
      </div>
    ),
  },
);

export default function AdminOverviewPage() {
  const { incidents, viewport, locality, selectedWardId, areaLabel } = useOfficerMap();
  const { error, wards } = useOfficerContext();
  const [now, setNow] = useState(0);

  useEffect(() => {
    const updateTime = () => setNow(Date.now());
    updateTime();
    const timer = window.setInterval(updateTime, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const intakeCount = incidents.filter((i) => i.status === "new" && i.stage === "unassigned").length;
  const verifyReviewCount = incidents.filter((i) => i.stage === "verification_submitted").length;
  const unassignedDeptCount = incidents.filter(
    (i) =>
      i.status !== "resolved" &&
      i.stage !== "not_accepted" &&
      !i.assignedUnit &&
      (i.stage === "received" || i.stage === "verification_submitted"),
  ).length;
  const slaSoonCount = incidents.filter((i) => {
    if (i.status === "resolved") return false;
    const sla = getIncidentSlaStatus(i);
    return !sla.isOverdue && sla.hoursRemaining <= 6;
  }).length;
  const slaOverdueCount = incidents.filter(
    (i) => i.status !== "resolved" && getIncidentSlaStatus(i).isOverdue,
  ).length;
  const resolveReviewCount = incidents.filter((i) => i.stage === "resolution_submitted").length;

  const actionQueues = [
    { label: "Chờ tiếp nhận", count: intakeCount, href: "/admin/reports?queue=intake", icon: Inbox, tone: "info" },
    { label: "Chờ xem kết quả xác minh", count: verifyReviewCount, href: "/admin/reports?queue=verify_review", icon: Eye, tone: "warning" },
    { label: "Chưa phân công đơn vị", count: unassignedDeptCount, href: "/admin/reports?queue=unassigned_dept", icon: Building2, tone: "default" },
    { label: "Sắp đến hạn xử lý", count: slaSoonCount, href: "/admin/reports?queue=sla_soon", icon: Hourglass, tone: "warning" },
    { label: "Quá hạn xử lý", count: slaOverdueCount, href: "/admin/reports?queue=sla_overdue", icon: AlertTriangle, tone: "danger" },
    { label: "Chờ xác nhận kết quả", count: resolveReviewCount, href: "/admin/reports?queue=resolve_review", icon: ShieldCheck, tone: "success" },
  ] as const;

  const { priority, updates } = getOverviewWork(incidents, now);

  return (
    <div className={`${styles.dashboard} space-y-3 sm:space-y-5`}>
      <header className={styles.pageHeader}>
        <h1>Tổng quan công việc</h1>

        <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
          <Link href="/admin/reports" className={portal.primary} style={{ minHeight: "38px", padding: "6px 12px", fontSize: ".88em" }}>
            <Inbox size={15} aria-hidden="true" /> Trung tâm xử lý
          </Link>
          <Link href="/admin/map" className={portal.secondary} style={{ minHeight: "38px", padding: "6px 12px", fontSize: ".88em" }}>
            <MapPin size={15} aria-hidden="true" /> Bản đồ hiện trường
          </Link>
        </div>
      </header>

      {error && (
        <p role="alert" className="text-sm font-semibold text-rose-700">
          {error}
        </p>
      )}

      {/* 6 Actionable Queues */}
      <section className={portal.localPanel} aria-label="Hàng đợi công việc">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5">
          {actionQueues.map((q) => {
            const Icon = q.icon;
            return (
              <Link
                key={q.label}
                href={q.href}
                className={portal.kpiTile}
                data-tone={q.tone}
                style={{
                  textDecoration: "none",
                  transition: "border-color .15s",
                  padding: "10px",
                  flexDirection: "column",
                  alignItems: "flex-start",
                  gap: "6px",
                }}
              >
                <span className={portal.kpiIcon} style={{ width: "30px", height: "30px" }}>
                  <Icon size={15} aria-hidden="true" />
                </span>
                <div>
                  <strong style={{ fontSize: "1.25em" }}>{q.count}</strong>
                  <span>{q.label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <div className={styles.dashboardGrid}>
        <section className={`${portal.localPanel} ${styles.priorityPanel}`} aria-labelledby="admin-queue-title">
          <div className={`${portal.sectionIntro} ${styles.overviewPanelTitle}`}>
            <h2 id="admin-queue-title" style={{ marginBottom: 0 }}>
              Hồ sơ ưu tiên xử lý
            </h2>
          </div>

          <div>
            {priority.length === 0 ? (
              <div className="py-10 text-center text-sm text-[var(--muted)]">
                <CheckCircle2 className="w-8 h-8 text-[#0D9488] mx-auto mb-2" />
                Hiện chưa có hồ sơ cần ưu tiên.
              </div>
            ) : (
              <ul className={styles.priorityList}>
                {priority.slice(0, 4).map(({ incident: item, action, deadline, urgency }) => (
                  <li key={item.id} className={styles.priorityRow}>
                    <div className={styles.priorityIdentity}>
                      <div className={styles.priorityTags}>
                        <span className={portal.lookupCodeBadge}>{item.code}</span>
                        <span className={`${portal.reportCategory} ${styles.priorityCategory}`}>
                          {item.categoryLabel || CATEGORY_LABELS[item.category]}
                        </span>
                      </div>
                      <h3>{item.title}</h3>
                      <p className={styles.priorityMeta}>
                        <MapPin size={13} aria-hidden="true" />
                        {item.address || item.neighborhood}
                      </p>
                      <p className={`${styles.priorityMeta} ${styles.priorityState}`}>
                        <Building2 size={13} aria-hidden="true" />
                        <span>
                          {getOfficerStageLabel(item)}
                          {item.assignedUnit && ` · ${item.assignedUnit}`}
                        </span>
                      </p>
                    </div>
                    <p className={styles.priorityReason}>
                      <CalendarClock size={16} aria-hidden="true" />
                      {action.reason}
                    </p>
                    <div className={styles.priorityAction}>
                      <div className={styles.priorityDeadline} data-urgency={urgency}>
                        <Clock size={13} aria-hidden="true" />
                        {Number.isFinite(deadline) ? (
                          <time dateTime={item.deadlineAt} title={dateTime.format(deadline)}>
                            {deadline < now ? "Quá hạn " : "Còn "}
                            {durationLabel(Math.abs(deadline - now))}
                          </time>
                        ) : (
                          <span>Chưa có hạn</span>
                        )}
                      </div>
                      <Link
                        href={reportDrawerHref(item.id, action.section)}
                        className={portal.primary}
                        aria-label={`${action.label} hồ sơ ${item.code}`}
                      >
                        <span>{action.label}</span>
                        <ChevronRight size={15} aria-hidden="true" />
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link href="/admin/reports" className={`${portal.more} ${styles.priorityFooter}`}>
            Xem tất cả hồ sơ <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </section>

        <div className={styles.dashboardRight}>
          <section className={portal.localPanel} aria-labelledby="admin-updates-title">
            <div className={`${portal.sectionIntro} ${styles.overviewPanelTitle}`}>
              <h2 id="admin-updates-title" style={{ marginBottom: 0 }}>
                Cập nhật mới cần chú ý
              </h2>
            </div>
            {updates.length === 0 ? (
              <p className={styles.emptyUpdates}>Chưa có cập nhật cần chú ý trong 7 ngày qua.</p>
            ) : (
              <ul className={styles.updateList}>
                {updates.map(({ type, time, ids, label, href }) => {
                  const Icon = updateIcons[type];
                  return (
                    <li key={type}>
                      <Link href={href} data-update={type} className={styles.updateLink}>
                        <Icon size={17} aria-hidden="true" />
                        <span>
                          <strong>
                            {ids.length}
                            {type === "verification" ? "" : " hồ sơ"}
                          </strong>{" "}
                          {label}
                        </span>
                        <time dateTime={new Date(time).toISOString()} title={dateTime.format(time)}>
                          {type === "dueToday"
                            ? `Còn ${durationLabel(time - now)}`
                            : type === "overdue"
                              ? `${ids.length > 1 ? "Lâu nhất " : "Quá "}${durationLabel(now - time)}`
                              : time > now - 60_000
                                ? "Vừa xong"
                                : `${durationLabel(now - time)} trước`}
                        </time>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className={portal.localPanel} style={{ display: "grid", gap: "10px" }}>
            <div className={`${portal.sectionIntro} ${styles.overviewPanelTitle}`}>
              <h2 style={{ marginBottom: 0 }}>Bản đồ hiện trường</h2>
              <Link href="/admin/map" className={portal.more}>
                Mở bản đồ đầy đủ <ExternalLink size={14} aria-hidden="true" />
              </Link>
            </div>
            <p className="text-xs text-[var(--muted)]">
              Địa bàn: <strong>{areaLabel}</strong> · Di chuyển chuột hoặc chạm điểm để xem nhanh mã sự cố và tiến độ.
            </p>
            {viewport ? (
              <DynamicAdminMap
                key={selectedWardId}
                compact
                items={incidents}
                viewport={viewport}
                wards={wards}
                selectedWardId={selectedWardId}
              />
            ) : (
              <p>Chưa có vị trí hồ sơ để hiển thị ở địa bàn này.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
