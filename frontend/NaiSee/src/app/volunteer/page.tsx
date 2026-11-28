"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Bike,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  List,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
} from "lucide-react";
import { mapVerificationTaskToIncident } from "@/lib/api/issue.adapter";
import { collectAllPages } from "@/lib/api/pagination";
import { CATEGORY_LABELS, calculateDistanceMeters } from "@/lib/incident-store";
import {
  getTaskStateFromVerificationDto,
  TASK_LABELS,
  type VolunteerTaskState,
} from "@/lib/volunteer-task";
import { masterDataService, type WardDto } from "@/services/master-data.service";
import {
  verificationsService,
  type VerificationTaskDto,
} from "@/services/verifications.service";
import portal from "@/app/home.module.css";
import styles from "./volunteer.module.css";
import VolunteerTaskDetails, {
  formatTaskDeadline,
  formatTaskDistance,
  useTaskLocation,
} from "./VolunteerTaskDetails";

const VolunteerMap = dynamic(
  () => import("@/components/map/IncidentMap").then(({ IncidentMap }) => IncidentMap),
  { ssr: false, loading: () => <p role="status">Đang tải bản đồ…</p> },
);

const tabs = {
  available: "Có thể nhận",
  mine: "Của tôi",
  completed: "Đã hoàn thành",
} as const;
type Tab = keyof typeof tabs;

const cards = [
  { state: "available", tab: "available", text: "Nhiệm vụ có thể nhận", icon: Layers, tone: "info" },
  { state: "inProgress", tab: "mine", text: "Đang thực hiện", icon: Bike, tone: "warning" },
  { state: "completed", tab: "completed", text: "Đã hoàn thành", icon: CheckCircle2, tone: "success" },
] as const;

const detailActions: Record<VolunteerTaskState, string> = {
  available: "Xem để nhận nhiệm vụ",
  assigned: "Xem nhiệm vụ được giao",
  accepted: "Xem để bắt đầu xác minh",
  inProgress: "Xem để gửi kết quả",
  submitted: "Xem kết quả đã gửi",
  needsRevision: "Xem để bổ sung kết quả",
  completed: "Xem kết quả xác minh",
  unsafe: "Xem lưu ý an toàn",
};

export default function VolunteerDashboardPage() {
  const location = useTaskLocation();
  const [rawTasks, setRawTasks] = useState<VerificationTaskDto[]>([]);
  const [wards, setWards] = useState<WardDto[]>([]);
  const [selectedWard, setSelectedWard] = useState("all");
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>("available");
  const [cardFilter, setCardFilter] = useState<VolunteerTaskState | null>(null);
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("deadline");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<"list" | "map">("list");

  const loadData = useCallback(async () => {
    const [res, wardRes] = await Promise.all([
      collectAllPages((page) =>
        verificationsService.listVolunteerTasks({
          page,
          limit: 100,
          ward: selectedWard !== "all" ? selectedWard : undefined,
        }),
      ),
      masterDataService.getWards(),
    ]);
    if (wardRes.success) {
      setWards(wardRes.data);
    }
    if (res.success) {
      setRawTasks(res.data);
      setLoadError(null);
    } else {
      setLoadError(res.error.message);
    }
    setIsLoaded(true);
  }, [selectedWard]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const tasks = useMemo(() => {
    return rawTasks.flatMap((raw) => {
      const state = getTaskStateFromVerificationDto(raw);
      if (!state) return [];
      const incident = mapVerificationTaskToIncident(raw);
      const taskTab: Tab =
        state === "available" ? "available" : state === "completed" ? "completed" : "mine";
      const deadlineAt = raw.dueAt ?? raw.issue.dueAt ?? undefined;
      return [
        {
          raw,
          incident,
          state,
          tab: taskTab,
          deadlineAt,
          distance: calculateDistanceMeters(
            location.origin.lat,
            location.origin.lng,
            incident.lat,
            incident.lng,
          ),
          deadline: Date.parse(deadlineAt ?? ""),
          latest: Date.parse(raw.updatedAt),
        },
      ];
    });
  }, [rawTasks, location.origin.lat, location.origin.lng]);

  const query = search.trim().toLocaleLowerCase("vi-VN");
  const matches = useMemo(
    () =>
      tasks
        .filter(
          (task) =>
            task.tab === tab &&
            (!cardFilter || task.state === cardFilter) &&
            (category === "all" || task.incident.category === category) &&
            (!query ||
              [task.incident.code, task.incident.title, task.incident.address, task.incident.neighborhood].some(
                (value) => value.toLocaleLowerCase("vi-VN").includes(query),
              )),
        )
        .sort((a, b) => {
          if (sort === "distance") return (a.distance || 0) - (b.distance || 0);
          if (sort === "latest") return b.latest - a.latest;
          return (a.deadline || Infinity) - (b.deadline || Infinity) || b.latest - a.latest;
        }),
    [tasks, tab, cardFilter, category, query, sort],
  );

  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(matches.length / pageSize));
  const visiblePage = Math.min(page, totalPages);
  const visible = matches.slice((visiblePage - 1) * pageSize, visiblePage * pageSize);
  const openDetail = visible.find(({ raw }) => raw.publicId === selectedId) ?? visible[0];

  function selectTab(next: Tab, filter: VolunteerTaskState | null = null) {
    setTab(next);
    setCardFilter(filter);
    setPage(1);
    setSelectedId(null);
  }

  return (
    <main className={styles.dashboard}>
      <section className={styles.intro} aria-labelledby="volunteer-title">
        <div>
          <p>Tỉnh Đồng Nai · {wards.length || 95} Phường/Xã</p>
          <h1 id="volunteer-title">Nhiệm vụ tình nguyện</h1>
        </div>
        <label className={styles.search}>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            aria-label="Tìm nhiệm vụ"
            placeholder="Tìm theo mã, nội dung hoặc địa chỉ"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
              setSelectedId(null);
            }}
          />
        </label>
      </section>

      <div className={styles.taskWorkspace}>
        {loadError && (
          <p role="alert" className={styles.taskError}>
            Không tải được danh sách nhiệm vụ: {loadError}
          </p>
        )}

        <section className={portal.localPanel} aria-label="Tổng quan nhiệm vụ">
          <div className={styles.taskKpis}>
            {cards.map(({ state, tab: cardTab, text, icon: Icon, tone }) => (
              <button
                type="button"
                key={state}
                className={portal.kpiTile}
                data-tone={tone}
                aria-pressed={tab === cardTab && (cardFilter === state || cardFilter === null)}
                onClick={() => selectTab(cardTab, cardTab === "mine" ? state : null)}
              >
                <span className={portal.kpiIcon}>
                  <Icon size={18} aria-hidden="true" />
                </span>
                <span>
                  <strong>{tasks.filter((task) => task.state === state).length}</strong>
                  <span>{text}</span>
                </span>
              </button>
            ))}
            <button
              type="button"
              className={portal.kpiTile}
              onClick={() => selectTab("available")}
            >
              <span className={portal.kpiIcon}>
                <Clock size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>{tasks.length}</strong>
                <span>Tổng nhiệm vụ hiển thị</span>
              </span>
            </button>
          </div>
        </section>

        <section className={`${portal.localPanel} ${styles.taskFilters}`} aria-label="Bộ lọc nhiệm vụ">
          <div className={styles.taskFilterRow}>
            <div className={portal.areaPills} role="group" aria-label="Nhóm nhiệm vụ">
              {(Object.keys(tabs) as Tab[]).map((key) => (
                <button
                  type="button"
                  key={key}
                  className={`${portal.areaPill} ${tab === key ? portal.areaPillActive : ""}`}
                  aria-pressed={tab === key}
                  onClick={() => selectTab(key)}
                >
                  {tabs[key]}
                </button>
              ))}
            </div>
            <div className={styles.taskViewModes} role="group" aria-label="Cách xem nhiệm vụ">
              <button
                type="button"
                className={portal.areaPill}
                aria-pressed={view === "list"}
                onClick={() => setView("list")}
              >
                <List size={16} /> Danh sách
              </button>
              <button
                type="button"
                className={portal.areaPill}
                aria-pressed={view === "map"}
                onClick={() => setView("map")}
              >
                <MapIcon size={16} /> Bản đồ
              </button>
            </div>
          </div>
          <div className={styles.taskFilterRow}>
            <div className="flex flex-wrap items-center gap-4 sm:gap-6 flex-1">
              <label className="flex items-center gap-2 text-sm text-[var(--muted)]">
                <span>Phường / Xã</span>
                <select
                  className="min-w-[165px]"
                  value={selectedWard}
                  onChange={(event) => {
                    setSelectedWard(event.target.value);
                    setPage(1);
                    setSelectedId(null);
                  }}
                >
                  <option value="all">Tất cả phường/xã ({wards.length || 95})</option>
                  {wards.map((w) => (
                    <option key={w.publicId} value={w.name}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 text-sm text-[var(--muted)]">
                <span>Danh mục</span>
                <select
                  className="min-w-[165px]"
                  value={category}
                  onChange={(event) => {
                    setCategory(event.target.value);
                    setPage(1);
                    setSelectedId(null);
                  }}
                >
                  <option value="all">Tất cả danh mục</option>
                  {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 text-sm text-[var(--muted)]">
                <span>Sắp xếp</span>
                <select
                  className="min-w-[165px]"
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value);
                    setPage(1);
                    setSelectedId(null);
                  }}
                >
                  <option value="deadline">Hạn xác minh</option>
                  <option value="distance">Gần vị trí nhất</option>
                  <option value="latest">Mới nhất</option>
                </select>
              </label>
            </div>
            <p role="status" className="font-semibold text-[var(--blue)]">
              {matches.length} nhiệm vụ{cardFilter && ` · ${TASK_LABELS[cardFilter]}`}
            </p>
          </div>
          <div className={`${styles.taskLocationHint} justify-between border-t border-[var(--line)] pt-2.5`}>
            <p>
              {location.hasGps
                ? "Khoảng cách đường chim bay từ vị trí GPS của bạn."
                : "Khoảng cách đường chim bay từ trung tâm tỉnh Đồng Nai."}
            </p>
            {!location.hasGps && (
              <button
                type="button"
                className={portal.more}
                style={{ minHeight: "32px" }}
                onClick={location.requestLocation}
                disabled={location.locating}
              >
                <Navigation size={15} aria-hidden="true" />{" "}
                {location.locating ? "Đang lấy vị trí…" : "Dùng vị trí của tôi"}
              </button>
            )}
            {location.locationError && <p role="status">{location.locationError}</p>}
          </div>
        </section>

        {view === "map" ? (
          <section className={styles.mapPanel} aria-label="Bản đồ nhiệm vụ">
            <VolunteerMap
              compact
              items={matches.map(({ incident }) => incident)}
              distanceOrigin={location.origin}
            />
          </section>
        ) : (
          <div
            className={styles.taskColumns}
            style={!openDetail ? { gridTemplateColumns: "minmax(0, 1fr)" } : undefined}
          >
            <section className={styles.taskList} aria-label="Danh sách nhiệm vụ">
              {visible.length === 0 ? (
                <div className={`${portal.localPanel} py-8 text-center`} role="status">
                  <p className="text-sm font-medium text-[var(--muted)]">
                    {!isLoaded
                      ? "Đang tải nhiệm vụ…"
                      : tab === "available"
                        ? "Hiện chưa có nhiệm vụ nào cần nhận."
                        : tab === "mine"
                          ? "Bạn chưa có nhiệm vụ nào đang thực hiện."
                          : "Bạn chưa hoàn thành nhiệm vụ nào."}
                  </p>
                </div>
              ) : (
                visible.map(({ raw, incident, state, deadlineAt, distance }) => {
                  const href = `/volunteer/tasks/${encodeURIComponent(raw.publicId)}`;
                  return (
                    <article
                      key={raw.publicId}
                      onClick={() => setSelectedId(raw.publicId)}
                      className={`${portal.localPanel} ${styles.taskRow} cursor-pointer`}
                      data-selected={openDetail?.raw.publicId === raw.publicId}
                    >
                      <div className={styles.taskTags}>
                        <span className={portal.lookupCodeBadge}>{incident.code}</span>
                        <span className={portal.reportCategory}>
                          {incident.categoryLabel || CATEGORY_LABELS[incident.category]}
                        </span>
                      </div>
                      <h2>
                        <button
                          type="button"
                          className={styles.taskDesktopAction}
                          onClick={() => setSelectedId(raw.publicId)}
                        >
                          {incident.title}
                        </button>
                        <Link href={href} className={styles.taskMobileLink}>
                          {incident.title}
                        </Link>
                      </h2>
                      <p className={styles.taskAddress}>
                        <MapPin size={15} aria-hidden="true" />
                        {incident.address || incident.neighborhood}
                      </p>
                      <p className={styles.taskBrief}>
                        <strong>Yêu cầu xác minh</strong>
                        <span>{raw.instruction?.trim() || "Chưa có yêu cầu cụ thể."}</span>
                      </p>
                      <div className={styles.taskRowFooter}>
                        <div className={styles.taskTags}>
                          <span className={styles.taskStatus} data-task-state={state}>
                            {TASK_LABELS[state]}
                          </span>
                          <span>{formatTaskDeadline(deadlineAt)}</span>
                          {Number.isFinite(distance) && <span>{formatTaskDistance(distance)}</span>}
                        </div>
                        <button
                          type="button"
                          className={`${portal.more} ${styles.taskDesktopAction}`}
                          onClick={() => setSelectedId(raw.publicId)}
                        >
                          {detailActions[state]} <ChevronRight size={15} aria-hidden="true" />
                        </button>
                        <Link href={href} className={`${portal.more} ${styles.taskMobileLink}`}>
                          {detailActions[state]} <ChevronRight size={15} aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  );
                })
              )}
              {totalPages > 1 && (
                <nav className={`${portal.localPanel} ${portal.reportPagination}`} aria-label="Phân trang nhiệm vụ">
                  <p>
                    Trang {visiblePage} / {totalPages}
                  </p>
                  <div className={portal.pageButtons}>
                    <button
                      type="button"
                      disabled={visiblePage === 1}
                      aria-label="Trang trước"
                      onClick={() => {
                        setPage(visiblePage - 1);
                        setSelectedId(null);
                      }}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      type="button"
                      disabled={visiblePage === totalPages}
                      aria-label="Trang sau"
                      onClick={() => {
                        setPage(visiblePage + 1);
                        setSelectedId(null);
                      }}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </nav>
              )}
            </section>
            {openDetail && (
              <aside className={styles.taskAside}>
                <VolunteerTaskDetails
                  key={openDetail.raw.publicId}
                  incident={openDetail.incident}
                  state={openDetail.state}
                  location={location}
                  verificationPublicId={openDetail.raw.publicId}
                  instruction={openDetail.raw.instruction}
                  deadlineAt={openDetail.deadlineAt}
                  onTaskChanged={async (updated) => {
                    await loadData();
                    if (updated) {
                      selectTab("mine");
                      setSelectedId(updated.publicId);
                    }
                  }}
                />
              </aside>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
