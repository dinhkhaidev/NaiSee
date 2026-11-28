"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  FileText,
  PlusCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  Star,
  MapPin,
  Bell,
  ArrowRight,
  Image as ImageIcon,
} from "lucide-react";
import { mapPublicIssueToIncident } from "@/lib/api/issue.adapter";
import { useAuth } from "@/lib/auth-context";
import { CATEGORY_LABELS, STATUS_LABELS } from "@/lib/incident-store";
import { issuesService } from "@/services/issues.service";
import { Incident } from "@/types/incident";
import { CitizenBottomNav } from "@/components/navigation/CitizenBottomNav";
import styles from "@/app/home.module.css";

const STATUS_STYLE_MAP: Record<string, string> = {
  new: "verifying",
  verifying: "verifying",
  in_progress: "in_progress",
  resolved: "resolved",
  reopened: "reopened",
};

export default function CitizenPortalPage() {
  const { user, isAuthenticated, isAuthReady, isLargeTextMode } = useAuth();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    let active = true;
    async function loadData() {
      if (!isAuthReady) return;
      if (!isAuthenticated) {
        setIncidents([]);
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      const res = await issuesService.getMine({ page: 1, limit: 50 });
      if (!active) return;
      if (res.success) {
        setIncidents(res.data.map(mapPublicIssueToIncident));
      } else {
        setIncidents([]);
      }
      setIsLoading(false);
    }
    void loadData();
    return () => {
      active = false;
    };
  }, [isAuthReady, isAuthenticated]);

  const filteredReports = useMemo(() => {
    return incidents.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchCode = item.code.toLowerCase().includes(q);
        const matchAddr = item.address.toLowerCase().includes(q);
        if (!matchTitle && !matchCode && !matchAddr) return false;
      }
      return true;
    });
  }, [incidents, categoryFilter, statusFilter, searchQuery]);

  const totalCount = incidents.length;
  const verifyingCount = incidents.filter((i) => i.status === "new" || i.status === "verifying").length;
  const inProgressCount = incidents.filter((i) => i.status === "in_progress").length;
  const resolvedCount = incidents.filter((i) => i.status === "resolved").length;
  const needsRatingCount = incidents.filter((i) => i.status === "resolved" && (!i.feedback || i.feedback.length === 0)).length;

  return (
    <div className={styles.home} data-large={isLargeTextMode}>
      <main id="main" className={`${styles.container} ${styles.explore}`} style={{ paddingBottom: "88px" }}>
        <header className={styles.myReportsHeader}>
          <div>
            <h1>Cổng Người Dân · {user.name}</h1>
            <p>{user.neighborhood} · Theo dõi phản ánh, tiến độ xử lý và đánh giá chất lượng phục vụ.</p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            <Link href="/citizen/notifications" className={styles.secondary}>
              <Bell size={17} aria-hidden="true" /> Thông báo
            </Link>
            <Link href="/report/new" className={styles.primary}>
              <PlusCircle size={17} aria-hidden="true" /> Gửi phản ánh mới
            </Link>
          </div>
        </header>

        {/* Telemetry KPI Row matching Homepage format */}
        <section className={styles.localPanel} style={{ marginBottom: "18px" }} aria-label="Tổng quan hồ sơ của bạn">
          <h2 style={{ marginBottom: "12px" }}>Tổng quan phản ánh của bạn</h2>
          <div className={styles.summaryKpiRow} style={{ marginTop: 0 }}>
            <div className={styles.kpiTile}>
              <span className={styles.kpiIcon}><FileText size={18} aria-hidden="true" /></span>
              <div>
                <strong>{totalCount}</strong>
                <span>Tổng phản ánh</span>
              </div>
            </div>
            <div className={styles.kpiTile} data-tone="warning">
              <span className={styles.kpiIcon}><AlertCircle size={18} aria-hidden="true" /></span>
              <div>
                <strong>{verifyingCount}</strong>
                <span>Chờ kiểm tra</span>
              </div>
            </div>
            <div className={styles.kpiTile} data-tone="info">
              <span className={styles.kpiIcon}><Clock size={18} aria-hidden="true" /></span>
              <div>
                <strong>{inProgressCount}</strong>
                <span>Đang xử lý</span>
              </div>
            </div>
            <div className={styles.kpiTile} data-tone="success">
              <span className={styles.kpiIcon}><CheckCircle2 size={18} aria-hidden="true" /></span>
              <div>
                <strong>{resolvedCount}</strong>
                <span>Đã hoàn thành</span>
              </div>
            </div>
          </div>
        </section>

        {needsRatingCount > 0 && (
          <section className={`${styles.localPanel} ${styles.myReportsBar}`} aria-label="Nhắc đánh giá">
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <Star size={20} style={{ color: "var(--blue)", flexShrink: 0 }} aria-hidden="true" />
              <div>
                <strong>Bạn có {needsRatingCount} phản ánh đã hoàn thành chờ đánh giá</strong>
                <p>Hãy chấm điểm 1–5 sao để phường cải thiện chất lượng xử lý hiện trường.</p>
              </div>
            </div>
            <button
              type="button"
              className={styles.secondary}
              onClick={() => setStatusFilter("resolved")}
            >
              Xem hồ sơ đã xong
            </button>
          </section>
        )}

        {/* Filter & Search Bar */}
        <section className={`${styles.localPanel} ${styles.reportFilters}`} style={{ marginBottom: "18px" }} aria-label="Lọc hồ sơ">
          <div className={styles.reportFiltersExtra} style={{ paddingBottom: "8px" }}>
            <label>
              Tìm theo mã, tiêu đề hoặc địa chỉ
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ví dụ: HT-2026-001, Đồng Khởi..."
              />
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
              Trạng thái
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">Tất cả trạng thái</option>
                {Object.entries(STATUS_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </label>
          </div>
        </section>

        {/* Reports List */}
        <section className={styles.localPanel} aria-labelledby="citizen-list-title">
          <div className={styles.sectionIntro} style={{ marginBottom: "12px" }}>
            <h2 id="citizen-list-title">Danh sách hồ sơ ({filteredReports.length})</h2>
            <Link href="/my-reports" className={styles.more}>
              Quản lý chi tiết <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>

          {isLoading ? (
            <p className={styles.distanceOrigin}>Đang tải hồ sơ phản ánh…</p>
          ) : !isAuthenticated ? (
            <div style={{ padding: "20px 0", textAlign: "center" }}>
              <p className={styles.distanceOrigin} style={{ marginBottom: "12px" }}>
                Đăng nhập OTP bằng số điện thoại để xem các phản ánh bạn đã gửi.
              </p>
              <Link href="/auth?redirect=/citizen" className={styles.primary}>
                Đăng nhập bằng OTP
              </Link>
            </div>
          ) : filteredReports.length === 0 ? (
            <p className={styles.distanceOrigin}>Không tìm thấy phản ánh nào phù hợp với bộ lọc hiện tại.</p>
          ) : (
            <ul className={`${styles.reports} ${styles.publicReportsList}`}>
              {filteredReports.map((item) => {
                const photo = item.resolvedImageUrl || item.imageUrl;
                return (
                  <li key={item.id}>
                    <Link href={`/my-reports/${item.code}`}>
                      <div className={styles.reportPhoto}>
                        {photo ? (
                          <img src={photo} alt={item.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        ) : (
                          <div className={styles.noPhoto}>
                            <ImageIcon size={20} aria-hidden="true" />
                            <span>Chưa có ảnh</span>
                          </div>
                        )}
                      </div>
                      <div className={styles.reportCopy}>
                        <span className={styles.reportCategory}>
                          {CATEGORY_LABELS[item.category]} · {item.code}
                        </span>
                        <h3>{item.title}</h3>
                        <p className={styles.address}>
                          <MapPin size={14} aria-hidden="true" />
                          <span>{item.address}, {item.neighborhood}</span>
                        </p>
                        <div className={styles.reportBottom}>
                          <span className={styles.reportStatus} data-status={STATUS_STYLE_MAP[item.status] ?? "in_progress"}>
                            {STATUS_LABELS[item.status]}
                          </span>
                          <span className={styles.reportAction}>Xem tiến độ →</span>
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
      <CitizenBottomNav />
    </div>
  );
}
