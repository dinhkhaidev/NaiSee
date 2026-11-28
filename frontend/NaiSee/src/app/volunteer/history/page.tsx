"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  Search,
  Star,
  ArrowRight,
  Inbox,
} from "lucide-react";
import {
  verificationsService,
  type VerificationTaskDto,
} from "@/services/verifications.service";
import { toUiCategory } from "@/lib/api/domain.adapter";
import type { BackendCategoryCode } from "@/lib/api/types";
import { CATEGORY_LABELS } from "@/lib/incidents-data";
import { useAuth } from "@/lib/auth-context";
import styles from "@/app/home.module.css";

const OUTCOME_LABEL: Record<string, string> = {
  STILL_EXISTS: "Sự cố có thật",
  ALREADY_RESOLVED: "Đã dọn / sửa",
  NOT_FOUND_OR_UNCLEAR: "Chưa rõ thực địa",
};

export default function VolunteerHistoryPage() {
  const { user, isLargeTextMode } = useAuth();
  const [submissions, setSubmissions] = useState<VerificationTaskDto[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    let active = true;
    async function loadHistory() {
      const res = await verificationsService.listVolunteerTasks({
        mine: true,
        limit: 100,
      });
      if (active && res.success) {
        setSubmissions(res.data);
      }
      if (active) setIsLoaded(true);
    }
    void loadHistory();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    return submissions.filter((task) => {
      const uiCategory = toUiCategory(task.issue.category.code as BackendCategoryCode);
      if (categoryFilter !== "all" && uiCategory !== categoryFilter) return false;
      if (statusFilter === "completed" && task.status !== "COMPLETED") return false;
      if (statusFilter === "active" && task.status === "COMPLETED") return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const match =
          task.issue.code.toLowerCase().includes(q) ||
          task.issue.title.toLowerCase().includes(q) ||
          task.issue.addressText.toLowerCase().includes(q) ||
          task.issue.ward.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [submissions, categoryFilter, statusFilter, searchQuery]);

  const completedList = submissions.filter((s) => s.status === "COMPLETED");
  const activeCount = submissions.length - completedList.length;

  return (
    <main id="main" className={`${styles.container} ${styles.explore}`} data-large={isLargeTextMode}>
      <header className={styles.myReportsHeader}>
        <div>
          <p>
            Đoàn viên {user.name} · {user.unit || "Chi đoàn Thanh niên Đồng Nai"} · {completedList.length} lượt hoàn thành
          </p>
          <h1>Lịch sử</h1>
        </div>
        <Link href="/volunteer" className={styles.primary}>
          Về danh sách nhiệm vụ <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </header>

      {/* Summary KPIs */}
      <section className={styles.localPanel} style={{ marginBottom: "18px" }} aria-label="Thống kê đóng góp">
        <h2 style={{ marginBottom: "12px" }}>Thành tích & Nhiệm vụ đã tham gia</h2>
        <div className={styles.summaryKpiRow} style={{ marginTop: 0 }}>
          <div className={styles.kpiTile}>
            <span className={styles.kpiIcon}><FileText size={18} aria-hidden="true" /></span>
            <div>
              <strong>{submissions.length}</strong>
              <span>Tổng nhiệm vụ nhận</span>
            </div>
          </div>
          <div className={styles.kpiTile} data-tone="success">
            <span className={styles.kpiIcon}><CheckCircle2 size={18} aria-hidden="true" /></span>
            <div>
              <strong>{completedList.length}</strong>
              <span>Đã hoàn thành</span>
            </div>
          </div>
          <div className={styles.kpiTile} data-tone="warning">
            <span className={styles.kpiIcon}><Clock size={18} aria-hidden="true" /></span>
            <div>
              <strong>{activeCount}</strong>
              <span>Đang thực hiện</span>
            </div>
          </div>
          <div className={styles.kpiTile} data-tone="info">
            <span className={styles.kpiIcon}><Star size={18} aria-hidden="true" /></span>
            <div>
              <strong>{completedList.length}</strong>
              <span>Lượt ghi nhận</span>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Filters */}
      <section className={`${styles.localPanel} ${styles.reportFilters}`} style={{ marginBottom: "18px" }} aria-label="Lọc lịch sử">
        <div className={styles.reportFiltersExtra} style={{ paddingBottom: "8px" }}>
          <label>
            Tìm theo mã, địa chỉ hoặc tiêu đề
            <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
              <Search size={15} style={{ position: "absolute", left: "10px", color: "var(--muted)" }} aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ví dụ: HT-2026-001, Đồng Khởi..."
                style={{ paddingLeft: "32px" }}
              />
            </div>
          </label>
          <label>
            Lĩnh vực
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="all">Tất cả lĩnh vực</option>
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </label>
          <label>
            Trạng thái nhiệm vụ
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">Tất cả trạng thái</option>
              <option value="completed">Đã xác minh</option>
              <option value="active">Đang thực hiện</option>
            </select>
          </label>
        </div>
      </section>

      {/* History List */}
      <section className={styles.localPanel} aria-labelledby="vol-history-list">
        <div className={styles.sectionIntro} style={{ marginBottom: "14px" }}>
          <h2 id="vol-history-list">Nhật ký nhiệm vụ ({filtered.length})</h2>
          <span className={styles.lookupCodeBadge} style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
            <Award size={14} aria-hidden="true" /> Đoàn Thanh niên Đồng Nai
          </span>
        </div>

        {!isLoaded ? (
          <p className={styles.distanceOrigin}>Đang tải lịch sử xác minh…</p>
        ) : filtered.length === 0 ? (
          <div style={{ padding: "32px 16px", textAlign: "center", color: "var(--muted)" }}>
            <Inbox size={32} style={{ margin: "0 auto 8px", opacity: 0.6 }} aria-hidden="true" />
            <p>{submissions.length === 0 ? "Bạn chưa nhận nhiệm vụ xác minh nào." : "Chưa có nhiệm vụ nào khớp với bộ lọc hiện tại."}</p>
          </div>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "10px" }}>
            {filtered.map((task) => {
              const uiCategory = toUiCategory(task.issue.category.code as BackendCategoryCode);
              const verResult =
                task.status === "COMPLETED"
                  ? task.outcome
                    ? OUTCOME_LABEL[task.outcome] ?? "Đã xác minh"
                    : "Đã xác minh"
                  : "Đang thực hiện";
              return (
                <li
                  key={`vol-hist-${task.publicId}`}
                  style={{
                    padding: "14px 16px",
                    borderRadius: "8px",
                    border: "1px solid var(--line)",
                    background: "var(--surface)",
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px 16px",
                  }}
                >
                  <div style={{ flex: "1 1 280px", minWidth: 0 }}>
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                      <span className={styles.lookupCodeBadge}>{task.issue.code}</span>
                      <span className={styles.reportCategory}>{CATEGORY_LABELS[uiCategory]}</span>
                      <span className={styles.reportStatus} data-status={task.status === "COMPLETED" ? "resolved" : "in_progress"}>
                        {verResult}
                      </span>
                    </div>
                    <strong style={{ display: "block", fontSize: "1.02em", color: "var(--text)" }}>{task.issue.title}</strong>
                    <p style={{ display: "flex", alignItems: "center", gap: "5px", margin: "4px 0 0", fontSize: ".86em", color: "var(--muted)" }}>
                      <MapPin size={14} aria-hidden="true" />
                      <span>{task.issue.addressText} ({task.issue.ward})</span>
                    </p>
                    {task.resultNote && (
                      <p style={{ margin: "4px 0 0", fontSize: ".85em", color: "var(--blue)", fontWeight: 600 }}>
                        Ghi chú: &ldquo;{task.resultNote}&rdquo;
                      </p>
                    )}
                  </div>

                  <Link
                    href={`/volunteer/tasks/${task.publicId}`}
                    className={styles.secondary}
                    style={{ minHeight: "40px", padding: "6px 14px", fontSize: ".88em" }}
                  >
                    Chi tiết <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
