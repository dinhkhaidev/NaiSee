"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { PublicReportCard } from "@/components/reports/PublicReportCard";
import { mapPublicIssueToIncident } from "@/lib/api/issue.adapter";
import type { BackendIssueStatus } from "@/lib/api/types";
import { useAuth } from "@/lib/auth-context";
import { CATEGORY_LABELS } from "@/lib/incident-store";
import { isPublicIncident } from "@/lib/public-incidents";
import { issuesService } from "@/services/issues.service";
import {
  masterDataService,
  type CategoryDto,
  type WardDto,
} from "@/services/master-data.service";
import type { Incident } from "@/types/incident";
import styles from "../home.module.css";

const pageSize = 6;

function uiStatusToBackend(status: string): BackendIssueStatus | undefined {
  if (status === "resolved") return "RESOLVED";
  if (status === "in_progress") return "IN_PROGRESS";
  return undefined;
}

export default function PublicReportsPage() {
  const { isLargeTextMode } = useAuth();
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [wards, setWards] = useState<WardDto[]>([]);
  const [items, setItems] = useState<Incident[] | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  const [query, setQuery] = useState("");
  const [categoryCode, setCategoryCode] = useState("all");
  const [area, setArea] = useState("all");
  const [status, setStatus] = useState("resolved");
  const [page, setPage] = useState(1);
  const resultsStart = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let active = true;
    async function loadMasterData() {
      const [catRes, wardRes] = await Promise.all([
        masterDataService.getCategories(),
        masterDataService.getWards(),
      ]);
      if (!active) return;
      if (catRes.success) {
        setCategories(catRes.data);
      }
      if (wardRes.success) {
        setWards(wardRes.data);
      }
    }
    void loadMasterData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      const res = await issuesService.list({
        page,
        limit: pageSize,
        status: uiStatusToBackend(status),
        categoryCode: categoryCode !== "all" ? categoryCode : undefined,
        ward: area !== "all" ? area : undefined,
        search: query.trim() || undefined,
      });
      if (!active) return;

      if (res.success) {
        const mapped = res.data.map(mapPublicIssueToIncident).filter(isPublicIncident);
        setItems(mapped);
        setTotal(res.meta?.total ?? mapped.length);
        setTotalPages(Math.max(1, res.meta?.totalPages ?? 1));
        setLoadError(null);
      } else {
        setItems([]);
        setTotal(0);
        setTotalPages(1);
        setLoadError(res.error.message);
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, status, categoryCode, area, query]);

  const results = items ?? [];
  const currentPage = Math.min(page, totalPages);
  const offset = (currentPage - 1) * pageSize;
  const resultCount =
    totalPages > 1 && total > 0
      ? `${offset + 1}–${Math.min(offset + results.length, total)} / ${total}`
      : total;
  const firstPageButton = Math.max(1, Math.min(currentPage - 1, totalPages - 2));
  const visiblePages = Array.from(
    { length: Math.min(totalPages, 3) },
    (_, index) => firstPageButton + index,
  );
  const extraFilters = [categoryCode, area].filter((value) => value !== "all").length;
  const areas = wards.map((w) => w.name);

  function updateFilter(setter: (value: string) => void, value: string) {
    setter(value);
    setPage(1);
  }

  function goToPage(nextPage: number) {
    setPage(nextPage);
    resultsStart.current?.focus({ preventScroll: true });
    resultsStart.current?.scrollIntoView({ behavior: "instant", block: "start" });
  }

  return (
    <div className={styles.home} data-large={isLargeTextMode}>
      <main className={`${styles.container} ${styles.explore} ${styles.publicReportsPage}`}>
        <h1>Phản ánh hiện trường</h1>
        <p>Xem các phản ánh công khai và kết quả xử lý tại các phường thuộc tỉnh Đồng Nai.</p>
        <div className={`${styles.localPanel} ${styles.reportFilters}`}>
          <div className={styles.reportFiltersMain}>
            <label>
              Tìm phản ánh
              <input
                type="search"
                placeholder="Tên sự cố, địa chỉ hoặc mã"
                value={query}
                onChange={(event) => updateFilter(setQuery, event.target.value)}
              />
            </label>
            <label>
              Trạng thái
              <select
                value={status}
                onChange={(event) => updateFilter(setStatus, event.target.value)}
              >
                <option value="resolved">Đã xử lý</option>
                <option value="in_progress">Đang giải quyết</option>
                <option value="all">Tất cả</option>
              </select>
            </label>
          </div>
          <details className={styles.reportFilterDetails}>
            <summary>
              Lọc thêm{extraFilters > 0 ? ` (${extraFilters})` : ""}{" "}
              <ChevronDown size={17} aria-hidden="true" />
            </summary>
            <div className={styles.reportFiltersExtra}>
              <label>
                Lĩnh vực
                <select
                  value={categoryCode}
                  onChange={(event) => updateFilter(setCategoryCode, event.target.value)}
                >
                  <option value="all">Tất cả lĩnh vực</option>
                  {categories.length > 0
                    ? categories.map((cat) => (
                        <option key={cat.publicId} value={cat.code}>
                          {cat.name}
                        </option>
                      ))
                    : Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                        <option
                          key={key}
                          value={
                            key === "road"
                              ? "ROAD_SURFACE"
                              : key === "streetlight"
                                ? "STREET_LIGHT"
                                : key.toUpperCase()
                          }
                        >
                          {label}
                        </option>
                      ))}
                </select>
              </label>
              <label>
                Phường
                <select
                  value={area}
                  onChange={(event) => updateFilter(setArea, event.target.value)}
                >
                  <option value="all">Toàn tỉnh Đồng Nai</option>
                  {areas.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </details>
        </div>
        <p ref={resultsStart} className={styles.resultsCount} role="status" tabIndex={-1}>
          {loadError ? (
            <span>Lỗi tải dữ liệu: {loadError}</span>
          ) : items ? (
            <>{resultCount} phản ánh</>
          ) : (
            "Đang tải phản ánh…"
          )}
        </p>
        {items && !loadError && !results.length && (
          <p className={styles.localPanel}>
            Chưa tìm thấy phản ánh phù hợp. Hãy thử đổi bộ lọc.
          </p>
        )}
        {results.length > 0 && (
          <ul className={`${styles.reports} ${styles.publicReportsList}`} role="list">
            {results.map((incident) => (
              <PublicReportCard key={incident.id} incident={incident} now={now} showResult />
            ))}
          </ul>
        )}
        {totalPages > 1 && (
          <nav className={styles.reportPagination} aria-label="Phân trang phản ánh">
            <p>
              Trang {currentPage} / {totalPages}
            </p>
            <div className={styles.pageButtons}>
              <button
                type="button"
                aria-label="Trang trước"
                disabled={currentPage === 1}
                onClick={() => goToPage(currentPage - 1)}
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              {visiblePages.map((number) => (
                <button
                  key={number}
                  type="button"
                  aria-label={`Trang ${number}`}
                  aria-current={number === currentPage ? "page" : undefined}
                  onClick={() => number !== currentPage && goToPage(number)}
                >
                  {number}
                </button>
              ))}
              <button
                type="button"
                aria-label="Trang sau"
                disabled={currentPage === totalPages}
                onClick={() => goToPage(currentPage + 1)}
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          </nav>
        )}
      </main>
    </div>
  );
}
