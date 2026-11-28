"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  Star,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Inbox,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { issuesService } from "@/services/issues.service";
import { CitizenBottomNav } from "@/components/navigation/CitizenBottomNav";
import styles from "@/app/home.module.css";

interface NotificationItem {
  id: string;
  type: "received" | "verifying" | "in_progress" | "resolved" | "rating_reminder";
  title: string;
  body: string;
  code: string;
  timestamp: string;
  sortTime: number;
  isRead: boolean;
  link: string;
}

function formatNotifTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function mapStageToNotifType(
  stage: string,
): NotificationItem["type"] {
  if (stage === "completed") return "resolved";
  if (
    stage === "department_assigned" ||
    stage === "work_accepted" ||
    stage === "resolution_submitted" ||
    stage === "resolution_review"
  ) {
    return "in_progress";
  }
  if (
    stage === "verification_requested" ||
    stage === "volunteer_assigned" ||
    stage === "verification_submitted"
  ) {
    return "verifying";
  }
  return "received";
}

export default function CitizenNotificationsPage() {
  const { user, isAuthenticated, isAuthReady, isLargeTextMode } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [readFilter, setReadFilter] = useState<"all" | "unread" | "read">("all");
  const [typeFilter, setTypeFilter] = useState<"all" | NotificationItem["type"]>("all");
  const [currentPage, setCurrentPage] = useState(1);

  const readStorageKey = `cp_notif_read_${user.id || "guest"}`;

  useEffect(() => {
    let active = true;
    async function loadNotifications() {
      if (!isAuthReady) return;
      if (!isAuthenticated) {
        setNotifications([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      let readIds = new Set<string>();
      try {
        const raw = localStorage.getItem(readStorageKey);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) {
          readIds = new Set(parsed.filter((x): x is string => typeof x === "string"));
        }
      } catch {}

      const mineRes = await issuesService.getMine({ page: 1, limit: 30 });
      if (!active) return;
      if (!mineRes.success) {
        setNotifications([]);
        setIsLoading(false);
        return;
      }

      const topIssues = mineRes.data.slice(0, 10);
      const detailResults = await Promise.all(
        topIssues.map((issue) => issuesService.getDetail(issue.code)),
      );
      if (!active) return;

      const items: NotificationItem[] = [];
      for (const detailRes of detailResults) {
        if (!detailRes.success) continue;
        const issue = detailRes.data;

        if (issue.status === "RESOLVED" && issue.feedbackSummary.totalCount === 0) {
          const id = `rating-${issue.code}`;
          const iso = issue.resolvedAt || issue.updatedAt;
          items.push({
            id,
            type: "rating_reminder",
            title: "Nhắc đánh giá chất lượng nghiệm thu",
            body: `Sự cố "${issue.title}" (${issue.code}) đã được xử lý. Hãy đánh giá mức độ hài lòng của bạn.`,
            code: issue.code,
            timestamp: formatNotifTime(iso),
            sortTime: new Date(iso).getTime() || 0,
            isRead: readIds.has(id),
            link: `/my-reports/${issue.code}`,
          });
        }

        const recentUpdates = [...issue.timeline].slice(-2).reverse();
        for (const update of recentUpdates) {
          const id = `tl-${update.publicId}`;
          const targetStage = update.newStage ?? issue.stage;
          const type = mapStageToNotifType(targetStage);
          const iso = update.timestamp || update.createdAt;
          const titleByType: Record<NotificationItem["type"], string> = {
            rating_reminder: "Nhắc đánh giá nghiệm thu",
            resolved: "Sự cố đã được xử lý hiện trường",
            in_progress: "Cập nhật tiến độ xử lý",
            verifying: "Cập nhật xác minh thực địa",
            received: "Cập nhật tiếp nhận hồ sơ",
          };
          const bodyText =
            type === "resolved"
              ? `UBND ${issue.ward} đã thông báo kết quả xử lý sự cố "${issue.title}" (${issue.code}). Nhấn để xem nội dung phản hồi và ảnh nghiệm thu.`
              : `${issue.title}: ${update.content}`;
          items.push({
            id,
            type,
            title: titleByType[type],
            body: bodyText,
            code: issue.code,
            timestamp: formatNotifTime(iso),
            sortTime: new Date(iso).getTime() || 0,
            isRead: readIds.has(id),
            link: `/my-reports/${issue.code}`,
          });
        }
      }

      items.sort((a, b) => b.sortTime - a.sortTime);
      setNotifications(items);
      setIsLoading(false);
    }
    void loadNotifications();
    return () => {
      active = false;
    };
  }, [isAuthReady, isAuthenticated, readStorageKey]);

  const persistReadIds = (nextItems: NotificationItem[]) => {
    try {
      const readIds = nextItems.filter((n) => n.isRead).map((n) => n.id);
      localStorage.setItem(readStorageKey, JSON.stringify(readIds));
    } catch {}
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (readFilter === "unread" && n.isRead) return false;
      if (readFilter === "read" && !n.isRead) return false;
      if (typeFilter !== "all" && n.type !== typeFilter) return false;
      return true;
    });
  }, [notifications, readFilter, typeFilter]);

  const PAGE_SIZE = 4;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const markAsRead = (id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, isRead: true } : n));
      persistReadIds(next);
      return next;
    });
  };

  const markAllAsRead = () => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, isRead: true }));
      persistReadIds(next);
      return next;
    });
  };

  const getIcon = (type: NotificationItem["type"]) => {
    switch (type) {
      case "rating_reminder":
        return <Star size={18} style={{ color: "#D97706" }} aria-hidden="true" />;
      case "resolved":
        return <CheckCircle2 size={18} style={{ color: "#0D9488" }} aria-hidden="true" />;
      case "in_progress":
        return <Clock size={18} style={{ color: "#0077B6" }} aria-hidden="true" />;
      case "verifying":
        return <Sparkles size={18} style={{ color: "#0096C7" }} aria-hidden="true" />;
      default:
        return <Bell size={18} style={{ color: "var(--blue)" }} aria-hidden="true" />;
    }
  };

  return (
    <div className={styles.home} data-large={isLargeTextMode}>
      <main id="main" className={`${styles.container} ${styles.explore}`} style={{ paddingBottom: "88px" }}>
        <Link href="/citizen" className={styles.more} style={{ marginBottom: "6px" }}>
          <ArrowLeft size={16} aria-hidden="true" /> Về Cổng Người Dân
        </Link>

        <header className={styles.myReportsHeader}>
          <div>
            <h1>Thông báo phản ánh</h1>
            <p>
              Cập nhật từng bước tiếp nhận, thẩm tra, thi công và nhắc đánh giá nghiệm thu
              {unreadCount > 0 ? ` · ${unreadCount} chưa đọc` : ""}.
            </p>
          </div>
          {unreadCount > 0 && (
            <button type="button" onClick={markAllAsRead} className={styles.secondary}>
              <CheckCheck size={17} aria-hidden="true" /> Đánh dấu đã đọc tất cả
            </button>
          )}
        </header>

        {/* Filter Bar */}
        <section className={styles.localPanel} style={{ marginBottom: "18px" }} aria-label="Lọc thông báo">
          <div className={styles.areaPills} style={{ margin: 0 }}>
            <button
              type="button"
              className={`${styles.areaPill} ${readFilter === "all" ? styles.areaPillActive : ""}`}
              onClick={() => { setReadFilter("all"); setCurrentPage(1); }}
            >
              Tất cả ({notifications.length})
            </button>
            <button
              type="button"
              className={`${styles.areaPill} ${readFilter === "unread" ? styles.areaPillActive : ""}`}
              onClick={() => { setReadFilter("unread"); setCurrentPage(1); }}
            >
              Chưa đọc ({unreadCount})
            </button>
            <button
              type="button"
              className={`${styles.areaPill} ${readFilter === "read" ? styles.areaPillActive : ""}`}
              onClick={() => { setReadFilter("read"); setCurrentPage(1); }}
            >
              Đã đọc ({notifications.length - unreadCount})
            </button>
            <select
              aria-label="Lọc theo loại thông báo"
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value as "all" | NotificationItem["type"]); setCurrentPage(1); }}
              style={{
                minHeight: "36px",
                padding: "4px 10px",
                borderRadius: "9999px",
                border: "1px solid var(--line)",
                background: "var(--surface)",
                color: "var(--text)",
                fontSize: ".86em",
                marginInlineStart: "auto",
              }}
            >
              <option value="all">Mọi loại thông báo</option>
              <option value="rating_reminder">Nhắc đánh giá</option>
              <option value="resolved">Đã xử lý xong</option>
              <option value="in_progress">Đang thi công</option>
              <option value="verifying">Đã xác minh</option>
              <option value="received">Mới tiếp nhận</option>
            </select>
          </div>
        </section>

        {/* Notifications List */}
        <section className={styles.localPanel} aria-labelledby="notif-list-heading">
          <h2 id="notif-list-heading" style={{ marginBottom: "14px" }}>
            Danh sách thông báo ({filtered.length})
          </h2>

          {!isAuthenticated ? (
            <div style={{ padding: "24px 16px", textAlign: "center", color: "var(--muted)" }}>
              <p style={{ marginBottom: "10px" }}>
                Đăng nhập OTP để nhận thông báo tiến độ phản ánh và nhắc đánh giá nghiệm thu của bạn.
              </p>
              <Link href="/auth?redirect=/citizen/notifications" className={styles.primary}>
                Đăng nhập bằng OTP
              </Link>
            </div>
          ) : isLoading ? (
            <p style={{ padding: "16px", color: "var(--muted)" }}>Đang tải thông báo...</p>
          ) : filtered.length === 0 ? (
            <div style={{ padding: "32px 16px", textAlign: "center", color: "var(--muted)" }}>
              <Inbox size={32} style={{ margin: "0 auto 8px", opacity: 0.6 }} aria-hidden="true" />
              <p>Không có thông báo nào phù hợp với bộ lọc hiện tại.</p>
            </div>
          ) : (
            <>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "10px" }}>
                {paginated.map((item) => (
                <li
                  key={item.id}
                  style={{
                    padding: "14px 16px",
                    borderRadius: "8px",
                    border: item.isRead ? "1px solid var(--line)" : "1px solid var(--blue)",
                    background: item.isRead ? "var(--surface)" : "var(--tint)",
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "flex-start",
                    gap: "12px 16px",
                  }}
                >
                  <span
                    className={styles.kpiIcon}
                    style={{ marginTop: "2px" }}
                    aria-hidden="true"
                  >
                    {getIcon(item.type)}
                  </span>

                  <div style={{ flex: "1 1 260px", minWidth: 0 }}>
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
                      <strong style={{ color: "var(--text)", fontSize: "1.02em" }}>{item.title}</strong>
                      {!item.isRead && (
                        <span
                          style={{
                            padding: "1px 8px",
                            borderRadius: "9999px",
                            background: "var(--blue)",
                            color: "var(--on-blue)",
                            fontSize: ".75em",
                            fontWeight: 700,
                          }}
                        >
                          Mới
                        </span>
                      )}
                      <span className={styles.lookupCodeBadge}>{item.code}</span>
                    </div>
                    <p style={{ margin: "5px 0", color: "var(--muted)", fontSize: ".93em" }}>{item.body}</p>
                    <span style={{ fontSize: ".82em", color: "var(--muted)" }}>{item.timestamp}</span>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", alignSelf: "center" }}>
                    {!item.isRead && (
                      <button
                        type="button"
                        onClick={() => markAsRead(item.id)}
                        className={styles.secondary}
                        style={{ minHeight: "38px", padding: "6px 12px", fontSize: ".85em" }}
                      >
                        Đã đọc
                      </button>
                    )}
                    <Link
                      href={item.link}
                      onClick={() => markAsRead(item.id)}
                      className={styles.primary}
                      style={{ minHeight: "38px", padding: "6px 12px", fontSize: ".85em" }}
                    >
                      Xem hồ sơ <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              ))}
              </ul>

              {totalPages > 1 && (
                <div className={styles.reportPagination} style={{ marginTop: "16px", paddingTop: "12px", borderTop: "1px solid var(--line)" }}>
                  <p className={styles.distanceOrigin}>
                    Trang <strong>{safePage}</strong> / {totalPages} ({filtered.length} thông báo)
                  </p>
                  <div className={styles.pageButtons} role="navigation" aria-label="Phân trang thông báo">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      aria-label="Trang trước"
                    >
                      <ChevronLeft size={16} aria-hidden="true" />
                    </button>
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        aria-current={pageNum === safePage ? "page" : undefined}
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      aria-label="Trang tiếp theo"
                    >
                      <ChevronRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </main>
      <CitizenBottomNav />
    </div>
  );
}
