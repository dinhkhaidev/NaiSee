"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, ChevronLeft, ChevronRight, MapPin, Smartphone, Users } from "lucide-react";
import { toBackendCategory, STAGE_LABEL_VI } from "@/lib/api/domain.adapter";
import { mapPublicIssueToIncident } from "@/lib/api/issue.adapter";
import { incidentStore } from "@/lib/incident-store";
import { getAdditionalSupportCount, getReportProgress, REPORT_PROGRESS_LABELS } from "@/lib/report-progress";
import { issuesService } from "@/services/issues.service";
import { mediaService } from "@/services/media.service";
import { Incident, OfflineReportQueueItem } from "@/types/incident";
import { useAuth } from "@/lib/auth-context";
import styles from "../home.module.css";

const MY_REPORTS_PAGE_SIZE = 5;

export default function MyReportsPage() {
  const { isAuthReady, isAuthenticated, isLargeTextMode, user, verifiedCitizenPhone } =
    useAuth();
  const [reports, setReports] = useState<Incident[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [offlineQueue, setOfflineQueue] = useState<OfflineReportQueueItem[]>([]);
  const [syncedCount, setSyncedCount] = useState<number | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [tab, setTab] = useState<"sent" | "joined">("sent");
  const [phoneHint, setPhoneHint] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const loadReports = useCallback(async () => {
    setOfflineQueue(incidentStore.getOfflineQueue());
    if (!isAuthReady) return;
    if (!isAuthenticated) {
      setReports([]);
      setLoadError(null);
      return;
    }

    const res = await issuesService.getMine({ page: 1, limit: 50 });
    if (res.success) {
      setReports(res.data.map(mapPublicIssueToIncident));
      setLoadError(null);
    } else {
      setReports([]);
      setLoadError(res.error.message);
    }
  }, [isAuthReady, isAuthenticated]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "joined") setTab("joined");
    const phoneParam = params.get("phone")?.replace(/\D/g, "") || "";
    if (phoneParam) setPhoneHint(phoneParam);
    void loadReports();
    const onStoreUpdate = () => setOfflineQueue(incidentStore.getOfflineQueue());
    window.addEventListener("cham-pho-store-update", onStoreUpdate);
    return () => window.removeEventListener("cham-pho-store-update", onStoreUpdate);
  }, [loadReports]);

  const handleSyncOffline = async () => {
    if (!isAuthenticated) {
      setLoadError("Vui lòng đăng nhập SĐT trước khi đồng bộ các phản ánh ngoại tuyến.");
      return;
    }
    setIsSyncing(true);
    let successCount = 0;
    try {
      const queue = incidentStore.getOfflineQueue();
      for (const item of queue) {
        const blob = await (await fetch(item.imageDataUri)).blob();
        const file = new File([blob], "offline-report.jpg", { type: "image/jpeg" });
        const uploadRes = await mediaService.upload(file, "BEFORE");
        if (!uploadRes.success) continue;

        const createRes = await issuesService.create({
          categoryCode: toBackendCategory(item.category),
          title: item.title,
          description: item.description || undefined,
          latitude: item.lat,
          longitude: item.lng,
          addressText: item.address,
          ward: item.neighborhood || "Phường Trấn Biên",
          imageUrls: [uploadRes.data.url],
        });
        if (createRes.success) {
          successCount++;
        }
      }
      if (successCount === queue.length) {
        localStorage.removeItem("cham_pho_offline_queue_v2");
      }
      setSyncedCount(successCount);
      await loadReports();
      setTimeout(() => setSyncedCount(null), 3500);
    } finally {
      setIsSyncing(false);
    }
  };

  const tabReports = useMemo(() => {
    if (!reports) return [];
    return reports.filter((item) => {
      const types = item.myReportTypes;
      if (!types || types.length === 0) return tab === "sent";
      return tab === "sent" ? types.includes("INITIAL") : types.includes("ME_TOO");
    });
  }, [reports, tab]);

  const filteredReports = useMemo(() => {
    return tabReports.filter((item) => {
      if (statusFilter !== "all" && getReportProgress(item) !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchCode = item.code.toLowerCase().includes(q);
        const matchAddr = item.address.toLowerCase().includes(q);
        if (!matchTitle && !matchCode && !matchAddr) return false;
      }
      return true;
    });
  }, [tabReports, statusFilter, searchQuery]);

  const activePhone = verifiedCitizenPhone || (isAuthenticated ? user.phone : null);

  return (
    <div className={styles.home} data-large={isLargeTextMode}>
      <main className={`${styles.container} ${styles.explore} ${styles.publicReportsPage}`}>
        <header className={styles.myReportsHeader}>
          <div>
            <h1>Phản ánh của tôi</h1>
            <p>Các phản ánh bạn đã gửi hoặc đã bấm &quot;Tôi cũng gặp&quot; được đồng bộ theo số điện thoại.</p>
          </div>
        </header>

        {isAuthReady && activePhone && (
          <section
            className={`${styles.localPanel} ${styles.myReportsPhone} ${styles.myReportsPhoneCurrent}`}
            aria-labelledby="current-lookup"
          >
            <div className={styles.myReportsPhoneInfo} role="status">
              <span className={styles.myReportsPhoneIcon} aria-hidden="true">
                <Check size={20} />
              </span>
              <div>
                <h2 id="current-lookup">Đang xem phản ánh</h2>
                <p>
                  Số điện thoại{" "}
                  <strong>
                    <span aria-hidden="true">•••• </span>
                    <span className="sr-only">kết thúc bằng </span>
                    {activePhone.trim().slice(-4)}
                  </strong>
                </p>
              </div>
            </div>
            <Link href="/auth?redirect=/my-reports" className={styles.secondary}>
              Đổi số điện thoại
            </Link>
          </section>
        )}

        {isAuthReady && !activePhone && (
          <section className={`${styles.localPanel} ${styles.myReportsPhone}`} aria-labelledby="phone-status-title">
            <div className={styles.myReportsPhoneInfo}>
              <span className={styles.myReportsPhoneIcon} aria-hidden="true">
                <Smartphone size={19} />
              </span>
              <div>
                <h2 id="phone-status-title">Tra cứu phản ánh theo số điện thoại</h2>
                <p>Đăng nhập OTP bằng số điện thoại để xem toàn bộ phản ánh của bạn.</p>
              </div>
            </div>
            <Link href="/auth?redirect=/my-reports" className={styles.secondary}>
              Xác thực bằng OTP
            </Link>
          </section>
        )}

        {offlineQueue.length > 0 && (
          <section className={`${styles.localPanel} ${styles.myReportsBar}`} aria-label="Phản ánh đã lưu">
            <div>
              <strong>{offlineQueue.length} phản ánh đang chờ gửi</strong>
              <p>Phản ánh đã được lưu trên thiết bị. Hãy đồng bộ khi có mạng.</p>
            </div>
            <button
              type="button"
              className={styles.secondary}
              disabled={isSyncing}
              onClick={() => void handleSyncOffline()}
            >
              {isSyncing ? "Đang đồng bộ..." : "Đồng bộ ngay"}
            </button>
          </section>
        )}
        {syncedCount !== null && <p role="status">Đã đồng bộ {syncedCount} phản ánh lên hệ thống.</p>}
        {loadError && <p role="alert" className="text-sm text-rose-700">{loadError}</p>}

        {isAuthReady && !isAuthenticated && (
          <section className={styles.localPanel}>
            <h2>Đăng nhập để xem phản ánh của bạn</h2>
            <p className="mt-1 mb-3 text-sm">
              {phoneHint
                ? `Xác thực OTP cho số điện thoại kết thúc bằng ${phoneHint.slice(-4)} để đồng bộ toàn bộ hồ sơ của bạn.`
                : "Sử dụng số điện thoại và mã OTP để đồng bộ các hồ sơ bạn đã gửi hoặc bấm \"Tôi cũng gặp\"."}
            </p>
            <Link href="/auth?redirect=/my-reports" className={styles.primary}>
              Đăng nhập bằng OTP
            </Link>
          </section>
        )}

        {isAuthenticated && (
          <div className={styles.myReportsTabs} role="group" aria-label="Danh sách phản ánh">
            <button
              type="button"
              className={styles.secondary}
              aria-pressed={tab === "sent"}
              onClick={() => {
                setTab("sent");
                setCurrentPage(1);
              }}
            >
              Đã gửi
            </button>
            <button
              type="button"
              className={styles.secondary}
              aria-pressed={tab === "joined"}
              onClick={() => {
                setTab("joined");
                setCurrentPage(1);
              }}
            >
              Sự cố đã ghi nhận
            </button>
          </div>
        )}

        <div className={`${styles.localPanel} ${styles.reportFilters} ${styles.reportFiltersMain} ${styles.myReportsFilters}`}>
          <label>
            Tìm phản ánh
            <input
              type="search"
              placeholder="Mã phản ánh, tên sự cố hoặc địa chỉ"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
            />
          </label>
          <label>
            Trạng thái
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="all">Tất cả</option>
              {Object.entries(REPORT_PROGRESS_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <p className={styles.resultsCount} role="status">
          {reports === null
            ? "Đang tải phản ánh…"
            : `${filteredReports.length} ${tab === "sent" ? "phản ánh" : "sự cố"}`}
        </p>

        {reports === null ? null : filteredReports.length === 0 ? (
          isAuthenticated ? (
            <section className={styles.localPanel}>
              <h2>
                {tabReports.length > 0
                  ? "Không tìm thấy phản ánh phù hợp"
                  : tab === "sent"
                    ? "Bạn chưa gửi phản ánh nào"
                    : "Chưa có sự cố trong mục này"}
              </h2>
              {tabReports.length > 0 && <p>Hãy thử từ khóa hoặc trạng thái khác.</p>}
            </section>
          ) : null
        ) : (() => {
          const totalPages = Math.max(1, Math.ceil(filteredReports.length / MY_REPORTS_PAGE_SIZE));
          const safePage = Math.min(currentPage, totalPages);
          const startIdx = (safePage - 1) * MY_REPORTS_PAGE_SIZE;
          const paginatedReports = filteredReports.slice(startIdx, startIdx + MY_REPORTS_PAGE_SIZE);
          return (
            <>
              <ul className={`${styles.reports} ${styles.publicReportsList} ${styles.myReportRows}`} role="list">
                {paginatedReports.map((item) => {
                  const resolved = item.status === "resolved";
                  const imageUrl = resolved ? item.resolvedImageUrl || item.imageUrl : item.imageUrl;
                  const supportCount = getAdditionalSupportCount(item.confirmationsCount);
                  return (
                    <li key={item.id}>
                      <Link href={`/my-reports/${item.code}`} data-photo={Boolean(imageUrl)}>
                        {imageUrl && (
                          <div className={styles.reportPhoto}>
                            <Image
                              src={imageUrl}
                              alt=""
                              fill
                              sizes="(max-width: 600px) 88px, 162px"
                              unoptimized
                            />
                          </div>
                        )}
                        <div className={styles.reportCopy}>
                          <h2>{item.title}</h2>
                          <div className={styles.detailMeta}>
                            <span className={styles.reportStatus} data-status={item.status}>
                              {STAGE_LABEL_VI[item.stage] ?? REPORT_PROGRESS_LABELS[getReportProgress(item)]}
                            </span>
                            <span className={styles.reportCategory}>{item.categoryLabel}</span>
                            <span className={styles.reportCategory}>{item.code}</span>
                          </div>
                          <span className={styles.address}>
                            <MapPin size={14} aria-hidden="true" /> {item.address}
                            {item.neighborhood?.trim() && ` (${item.neighborhood.trim()})`}
                          </span>
                          {item.intakeNote && (
                            <p className="text-xs text-[#23537A]">Ghi chú tiếp nhận: {item.intakeNote}</p>
                          )}
                          <div className={styles.reportBottom}>
                            <div className={styles.reportDetails}>
                              <time dateTime={item.updatedAt}>
                                Cập nhật {new Date(item.updatedAt).toLocaleDateString("vi-VN")}
                              </time>
                              {supportCount > 0 && (
                                <span className={styles.reportSupport}>
                                  <Users size={15} aria-hidden="true" />
                                  <span>
                                    <strong>{supportCount}</strong> người cũng gặp sự cố này
                                  </span>
                                </span>
                              )}
                            </div>
                            <span className={styles.reportAction}>
                              {resolved ? "Xem kết quả" : "Xem tiến độ"}{" "}
                              <ArrowRight size={16} aria-hidden="true" />
                            </span>
                          </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>

              {totalPages > 1 && (
                <nav className={styles.reportPagination} aria-label="Phân trang phản ánh của tôi">
                  <p className="text-sm text-[var(--muted)]">
                    Trang <strong>{safePage}</strong> / {totalPages} · Hiển thị {startIdx + 1}–
                    {Math.min(startIdx + MY_REPORTS_PAGE_SIZE, filteredReports.length)} trên {filteredReports.length}
                  </p>
                  <div className={styles.pageButtons}>
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      aria-label="Trang trước"
                    >
                      <ChevronLeft size={16} aria-hidden="true" />
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        type="button"
                        aria-current={page === safePage ? "page" : undefined}
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      aria-label="Trang sau"
                    >
                      <ChevronRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </nav>
              )}
            </>
          );
        })()}
      </main>
    </div>
  );
}
