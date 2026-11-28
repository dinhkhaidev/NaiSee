"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  Search,
  CheckCircle2,
  Shield,
  Award,
  Phone,
  MapPin,
  ToggleLeft,
  ToggleRight,
  UserCheck,
  UserX,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { staffService, type StaffVolunteerDto } from "@/services/staff.service";
import portal from "@/app/home.module.css";
import styles from "../admin.module.css";

const VOLUNTEERS_PER_PAGE = 5;

interface VolunteerUser {
  id: string;
  name: string;
  unionId: string;
  phone: string;
  neighborhood: string;
  status: "active" | "suspended";
  totalVerified: number;
  activeClaims: number;
  reliabilityScore: number;
  joinedDate: string;
  badges: string[];
}

const STATUS_META: Record<"active" | "suspended", { label: string; badgeClass: string; dotClass: string }> = {
  active: {
    label: "Hoạt động",
    badgeClass: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    dotClass: "bg-emerald-500",
  },
  suspended: {
    label: "Tạm dừng",
    badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40",
    dotClass: "bg-rose-600",
  },
};

function mapVolunteerDto(dto: StaffVolunteerDto, index: number): VolunteerUser {
  const badges: string[] = [];
  if (dto.totalVerified >= 10) badges.push("Xác minh chuẩn xác");
  if (dto.activeClaims > 0) badges.push("Đang tác nghiệp hiện trường");
  if (badges.length === 0) badges.push("Đoàn viên thanh niên");

  return {
    id: dto.publicId,
    name: dto.fullName,
    unionId: `ĐTN-${String(index + 1).padStart(3, "0")}`,
    phone: dto.phone,
    neighborhood: dto.ward || "Phường Trấn Biên",
    status: dto.isActive ? "active" : "suspended",
    totalVerified: dto.totalVerified,
    activeClaims: dto.activeClaims,
    reliabilityScore: dto.reliabilityScore,
    joinedDate: new Date(dto.joinedAt).toLocaleDateString("vi-VN"),
    badges,
  };
}

export default function AdminVolunteersPage() {
  const [volunteers, setVolunteers] = useState<VolunteerUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [neighborhoodFilter, setNeighborhoodFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "danger" } | null>(null);

  const loadVolunteers = useCallback(async () => {
    setIsLoading(true);
    const res = await staffService.listVolunteers();
    if (res.success) {
      const mapped = res.data.map(mapVolunteerDto);
      setVolunteers(mapped);
      setSelectedId((prev) => prev || mapped[0]?.id || "");
      setLoadError(null);
    } else {
      setLoadError(res.error.message);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadVolunteers();
  }, [loadVolunteers]);

  const showToast = (message: string, tone: "success" | "danger" = "success") => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 2800);
  };

  const handleToggleStatus = async (vol: VolunteerUser) => {
    if (togglingId) return;
    const nextActive = vol.status !== "active";
    setTogglingId(vol.id);
    try {
      const res = await staffService.updateVolunteerStatus(vol.id, nextActive);
      if (!res.success) {
        setLoadError(res.error.message);
        return;
      }
      setVolunteers((prev) =>
        prev.map((v, idx) => (v.id === vol.id ? mapVolunteerDto(res.data, idx) : v)),
      );
      showToast(
        `Đã ${nextActive ? "kích hoạt" : "tạm dừng"} quyền tác nghiệp của ${vol.name}`,
        nextActive ? "success" : "danger",
      );
    } finally {
      setTogglingId(null);
    }
  };

  const wards = useMemo(
    () =>
      [...new Set(volunteers.map((v) => v.neighborhood).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, "vi"),
      ),
    [volunteers],
  );

  const filteredVolunteers = useMemo(() => {
    return volunteers.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (neighborhoodFilter !== "all" && item.neighborhood !== neighborhoodFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (
          !item.name.toLowerCase().includes(q) &&
          !item.unionId.toLowerCase().includes(q) &&
          !item.phone.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [volunteers, statusFilter, neighborhoodFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredVolunteers.length / VOLUNTEERS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedVolunteers = filteredVolunteers.slice(
    (safePage - 1) * VOLUNTEERS_PER_PAGE,
    safePage * VOLUNTEERS_PER_PAGE,
  );

  const selectedVolunteer =
    volunteers.find((v) => v.id === selectedId) || paginatedVolunteers[0] || filteredVolunteers[0] || null;

  const activeCount = volunteers.filter((v) => v.status === "active").length;
  const totalVerified = volunteers.reduce((acc, v) => acc + v.totalVerified, 0);
  const activeClaimsTotal = volunteers.reduce((acc, v) => acc + v.activeClaims, 0);

  return (
    <div className={`${styles.dashboard} space-y-4`}>
      <header className={styles.pageHeader}>
        <h1>Quản lý &amp; Điều phối Tình nguyện viên</h1>
      </header>

      {loadError && (
        <p role="alert" className="text-sm font-semibold text-rose-700">
          {loadError}
        </p>
      )}
      {toast && (
        <div
          role="status"
          className={`px-3.5 py-2.5 rounded-lg border text-sm font-semibold ${
            toast.tone === "danger"
              ? "bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-700 dark:text-rose-200"
              : "bg-teal-50 dark:bg-teal-950/60 border-teal-600 text-teal-800 dark:text-teal-200"
          }`}
        >
          {toast.message}
        </div>
      )}

      <section className={portal.localPanel} aria-label="Thống kê tình nguyện viên">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className={portal.kpiTile} data-tone="info">
            <span className={portal.kpiIcon}><Users size={18} aria-hidden="true" /></span>
            <div>
              <strong>{volunteers.length}</strong>
              <span>Tổng đoàn viên</span>
            </div>
          </div>
          <div className={portal.kpiTile} data-tone="success">
            <span className={portal.kpiIcon}><UserCheck size={18} aria-hidden="true" /></span>
            <div>
              <strong>{activeCount}</strong>
              <span>Đang hoạt động</span>
            </div>
          </div>
          <div className={portal.kpiTile} data-tone="warning">
            <span className={portal.kpiIcon}><Shield size={18} aria-hidden="true" /></span>
            <div>
              <strong>{activeClaimsTotal}</strong>
              <span>Nhiệm vụ đang nhận</span>
            </div>
          </div>
          <div className={portal.kpiTile}>
            <span className={portal.kpiIcon}><Award size={18} aria-hidden="true" /></span>
            <div>
              <strong>{totalVerified}</strong>
              <span>Lượt xác minh đã nộp</span>
            </div>
          </div>
        </div>
      </section>

      <section className={portal.localPanel} style={{ padding: "12px 14px" }} aria-label="Bộ lọc tình nguyện viên">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className={portal.searchInputWrap}>
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Tìm tên, mã đoàn viên, SĐT"
              aria-label="Tìm kiếm tình nguyện viên"
            />
          </div>

          <select
            aria-label="Lọc theo trạng thái"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            style={{
              minHeight: "40px",
              padding: "0 12px",
              borderRadius: "8px",
              border: "1px solid var(--line)",
              background: "var(--surface)",
              color: "var(--text)",
            }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Hoạt động</option>
            <option value="suspended">Tạm dừng</option>
          </select>

          <select
            aria-label="Lọc theo địa bàn"
            value={neighborhoodFilter}
            onChange={(e) => {
              setNeighborhoodFilter(e.target.value);
              setCurrentPage(1);
            }}
            style={{
              minHeight: "40px",
              padding: "0 12px",
              borderRadius: "8px",
              border: "1px solid var(--line)",
              background: "var(--surface)",
              color: "var(--text)",
            }}
          >
            <option value="all">Tất cả địa bàn</option>
            {wards.map((ward) => (
              <option key={ward} value={ward}>
                {ward}
              </option>
            ))}
          </select>
        </div>
      </section>

      {isLoading ? (
        <p className="text-sm text-[var(--muted)]">Đang tải danh sách tình nguyện viên...</p>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <section className="lg:col-span-7 space-y-2.5" aria-label="Danh sách tình nguyện viên">
          {filteredVolunteers.length === 0 ? (
            <div className={portal.localPanel} style={{ padding: "24px", textAlign: "center" }}>
              <p className="text-sm text-[var(--muted)]">
                {isLoading ? "Đang tải..." : "Không tìm thấy tình nguyện viên phù hợp."}
              </p>
            </div>
          ) : (
            paginatedVolunteers.map((vol) => {
              const isSelected = selectedVolunteer?.id === vol.id;
              const statusMeta = STATUS_META[vol.status];
              return (
                <article
                  key={vol.id}
                  onClick={() => setSelectedId(vol.id)}
                  className={portal.localPanel}
                  style={{
                    cursor: "pointer",
                    borderColor:
                      vol.status === "suspended"
                        ? "#E11D48"
                        : isSelected
                          ? "var(--blue)"
                          : undefined,
                    background: isSelected ? "var(--tint)" : undefined,
                    padding: "14px",
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={portal.lookupCodeBadge}>{vol.unionId}</span>
                      <span className={portal.reportCategory}>{vol.neighborhood}</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-semibold ${statusMeta.badgeClass}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} aria-hidden="true" />
                      {statusMeta.label}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 style={{ fontSize: "1.04em", margin: 0 }}>{vol.name}</h2>
                      <p className="text-xs text-[var(--muted)] mt-0.5 flex items-center gap-1.5">
                        <Phone size={13} aria-hidden="true" /> {vol.phone} · Tin cậy{" "}
                        <strong>{vol.reliabilityScore}%</strong>
                      </p>
                    </div>
                    <div className="text-right text-xs">
                      <strong className="text-base text-[var(--blue)] block">{vol.totalVerified}</strong>
                      <span className="text-[var(--muted)]">xác minh</span>
                    </div>
                  </div>
                </article>
              );
            })
          )}

          {filteredVolunteers.length > 0 && (
            <nav className={portal.reportPagination} aria-label="Phân trang danh sách tình nguyện viên">
              <p className="text-xs text-[var(--muted)]">
                Hiển thị{" "}
                <strong>
                  {(safePage - 1) * VOLUNTEERS_PER_PAGE + 1}–
                  {Math.min(safePage * VOLUNTEERS_PER_PAGE, filteredVolunteers.length)}
                </strong>{" "}
                / {filteredVolunteers.length} tình nguyện viên
              </p>
              <div className={portal.pageButtons}>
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
        </section>

        <aside className="lg:col-span-5 lg:sticky lg:top-20" aria-label="Chi tiết tình nguyện viên">
          {selectedVolunteer ? (
            <section className={portal.localPanel} style={{ display: "grid", gap: "12px" }}>
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--line)]">
                <div>
                  <span className={portal.lookupCodeBadge}>{selectedVolunteer.unionId}</span>
                  <h2 style={{ fontSize: "1.15em", marginTop: "6px" }}>{selectedVolunteer.name}</h2>
                  <p className="text-xs text-[var(--muted)] flex items-center gap-1 mt-0.5">
                    <MapPin size={13} aria-hidden="true" /> {selectedVolunteer.neighborhood}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-semibold ${STATUS_META[selectedVolunteer.status].badgeClass}`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${STATUS_META[selectedVolunteer.status].dotClass}`}
                    aria-hidden="true"
                  />
                  {STATUS_META[selectedVolunteer.status].label}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-lg bg-[var(--tint)] border border-[var(--line)]">
                  <strong className="block text-base text-[var(--blue)]">{selectedVolunteer.totalVerified}</strong>
                  <span className="text-[11px] text-[var(--muted)]">Đã xác minh</span>
                </div>
                <div className="p-2.5 rounded-lg bg-[var(--tint)] border border-[var(--line)]">
                  <strong className="block text-base text-[var(--text)]">{selectedVolunteer.activeClaims}</strong>
                  <span className="text-[11px] text-[var(--muted)]">Đang nhận</span>
                </div>
                <div className="p-2.5 rounded-lg bg-[var(--tint)] border border-[var(--line)]">
                  <strong className="block text-base text-[#0D9488]">{selectedVolunteer.reliabilityScore}%</strong>
                  <span className="text-[11px] text-[var(--muted)]">Độ tin cậy</span>
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <p className="flex items-center gap-1.5 text-[var(--text)]">
                  <Phone size={14} className="text-[var(--blue)]" aria-hidden="true" />
                  <span>Số điện thoại: <strong>{selectedVolunteer.phone}</strong></span>
                </p>
                <p className="flex items-center gap-1.5 text-[var(--text)]">
                  <CheckCircle2 size={14} className="text-[#0D9488]" aria-hidden="true" />
                  <span>Tham gia từ: <strong>{selectedVolunteer.joinedDate}</strong></span>
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {selectedVolunteer.badges.map((b) => (
                  <span key={b} className={portal.reportCategory}>
                    {b}
                  </span>
                ))}
              </div>

              <button
                type="button"
                disabled={togglingId === selectedVolunteer.id}
                onClick={() => void handleToggleStatus(selectedVolunteer)}
                className={selectedVolunteer.status === "active" ? portal.secondary : portal.primary}
                style={{ width: "100%" }}
              >
                {selectedVolunteer.status === "active" ? (
                  <>
                    <ToggleRight size={17} aria-hidden="true" />
                    <UserX size={15} aria-hidden="true" />
                    <span>Tạm dừng quyền tác nghiệp</span>
                  </>
                ) : (
                  <>
                    <ToggleLeft size={17} aria-hidden="true" />
                    <UserCheck size={15} aria-hidden="true" />
                    <span>Kích hoạt lại quyền tác nghiệp</span>
                  </>
                )}
              </button>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
