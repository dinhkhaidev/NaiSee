"use client";

import { Fragment, Suspense, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Clock, Inbox, Search, X } from "lucide-react";
import { mapPublicIssueToIncident } from "@/lib/api/issue.adapter";
import { CATEGORY_LABELS, getIncidentSlaStatus } from "@/lib/incident-store";
import { ALL_DONG_NAI, getDongNaiLocality, incidentLocalityId } from "@/lib/dong-nai-localities";
import { getVolunteerAssignment } from "@/lib/volunteer-task";
import { staffService } from "@/services/staff.service";
import type { Incident } from "@/types/incident";
import portal from "@/app/home.module.css";
import { OfficerArea, useOfficerContext, useOfficerIncidents } from "../OfficerArea";
import styles from "../admin.module.css";
import {
  CaseActions,
  CaseEvidence,
  CaseHistory,
  CaseLifecycle,
  CaseTitle,
  getCaseStageLabel,
  useCaseDirection,
} from "./CaseWorkspace";
import {
  caseDetailsHref,
  caseIsClosed,
  formatCaseDeadline,
  getCaseActionLabel,
  getCaseDeadline,
  getCasePhase,
} from "./case-workflow";

const filters = [
  ["all", "Tất cả"],
  ["intake", "Chờ tiếp nhận"],
  ["verifying", "Đang xác minh"],
  ["unassigned_dept", "Chưa phân công"],
  ["processing", "Đang xử lý"],
  ["completed", "Đã kết thúc"],
] as const;

function matchesQueue(incident: Incident, queue: string) {
  switch (queue) {
    case "intake":
      return incident.stage === "unassigned";
    case "verify_review":
      return incident.stage === "verification_submitted";
    case "verifying":
      return getCasePhase(incident) === 1;
    case "unassigned_dept":
      return !incident.assignedUnit && ["received", "reopened", "verification_submitted"].includes(incident.stage);
    case "resolve_review":
      return incident.stage === "resolution_submitted" || incident.stage === "resolution_review";
    case "processing":
      return getCasePhase(incident) === 3 || (getCasePhase(incident) === 4 && !caseIsClosed(incident));
    case "completed":
      return caseIsClosed(incident);
    case "sla_soon": {
      const timing = getIncidentSlaStatus(incident);
      return !timing.isResolved && !timing.isOverdue && timing.hoursRemaining <= 6;
    }
    case "sla_overdue":
      return getIncidentSlaStatus(incident).isOverdue;
    default:
      return true;
  }
}

function personResponsible(incident: Incident) {
  if (getCasePhase(incident) === 1) {
    return incident.assignedVolunteerName || getVolunteerAssignment(incident)?.assigneeName || "Chưa có người nhận xác minh";
  }
  return incident.assignedUnit || "Chưa phân công đơn vị";
}

function ProcessingCenter() {
  const params = useSearchParams();
  const incidents = useOfficerIncidents();
  const { error, wards } = useOfficerContext();
  const locality = useContext(OfficerArea);
  const records = incidents ?? [];
  const listStart = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!incidents || !window.location.hash.startsWith("#case-")) return;
    const target = [...document.querySelectorAll("tr[id]")].find(
      (row) => "#case-" + encodeURIComponent(row.id.slice("case-".length)) === window.location.hash,
    );
    target?.scrollIntoView({ block: "center" });
  }, [incidents]);

  const queue = params.get("queue") || (params.get("stage") === "resolution_submitted" ? "resolve_review" : "all");
  const timing = params.get("timing") ?? "all";
  const id = params.get("id");
  const focus = params.get("focus");
  const linkedIds = params.get("ids");
  const selected = records.find((item) => item.id === id || item.code === id);
  const search = params.get("search") ?? "";
  const category = params.get("category") ?? "all";
  const neighborhood = locality === ALL_DONG_NAI ? "all" : params.get("neighborhood") ?? "all";
  const sort = params.get("sort") ?? "newest";
  const linked = linkedIds ? new Set(linkedIds.split(",")) : null;
  const query = search.trim().toLocaleLowerCase("vi-VN");

  const matching = records
    .filter((incident) => {
      if ((linked && !linked.has(incident.id)) || !matchesQueue(incident, queue)) return false;
      if (category !== "all" && incident.category !== category) return false;
      if (neighborhood !== "all" && incident.neighborhood !== neighborhood) return false;
      const deadline = getCaseDeadline(incident)?.time ?? NaN;
      if (timing === "overdue" && !(deadline < now)) return false;
      if (timing === "soon" && !(deadline >= now && deadline - now <= 6 * 3_600_000)) return false;
      if (timing === "no-date" && (caseIsClosed(incident) || Number.isFinite(deadline))) return false;
      return (
        !query ||
        [incident.code, incident.title, incident.address, incident.neighborhood].some((value) =>
          value?.toLocaleLowerCase("vi-VN").includes(query),
        )
      );
    })
    .sort((a, b) => {
      if (sort === "deadline") {
        const first = getCaseDeadline(a)?.time || Infinity;
        const second = getCaseDeadline(b)?.time || Infinity;
        if (first !== second) return first - second;
      }
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(matching.length / pageSize));
  const page = Math.min(totalPages, Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1));
  const offset = (page - 1) * pageSize;
  const visible = matching.slice(offset, offset + pageSize);
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (number) => totalPages <= 5 || number === 1 || number === totalPages || Math.abs(number - page) <= 1,
  );

  function goToPage(number: number) {
    if (number === page) return;
    update({ page: String(number) });
    listStart.current?.scrollIntoView({ block: "start" });
  }

  function listHref() {
    const next = new URLSearchParams(params.toString());
    next.delete("id");
    if (!linkedIds) next.delete("focus");
    next.set("page", String(page));
    return `/admin/reports?${next}`;
  }

  function update(values: Record<string, string | null>, resetPage = false) {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(values)) {
      if (!value || value === "all") next.delete(key);
      else next.set(key, value);
    }
    if (resetPage) next.delete("page");
    window.history.replaceState(null, "", `/admin/reports${next.size ? "?" + next : ""}`);
  }

  function wardLabelForIncident(incident: Incident) {
    if (incident.wardPublicId) {
      const match = wards.find((w) => w.publicId === incident.wardPublicId);
      if (match) return match.name;
    }
    return incident.neighborhood || getDongNaiLocality(incidentLocalityId(incident))?.label || "Chưa xác định địa bàn";
  }

  return (
    <div className={`${styles.dashboard} ${styles.caseCenter}`}>
      <header className={styles.pageHeader}>
        <h1>Trung tâm xử lý hồ sơ</h1>
      </header>

      {error && (
        <p role="alert" className="text-sm font-semibold text-rose-700 mb-3">
          {error}
        </p>
      )}

      <section className={`${portal.localPanel} ${styles.caseFilters}`} aria-label="Bộ lọc hồ sơ">
        <div className={portal.areaPills} role="group" aria-label="Giai đoạn xử lý">
          {filters.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={queue === key || (key === "all" && queue.startsWith("sla_"))}
              className={`${portal.areaPill} ${queue === key || (key === "all" && queue.startsWith("sla_")) ? portal.areaPillActive : ""}`}
              onClick={() =>
                update(
                  {
                    queue: key,
                    stage: null,
                    timing: queue === "sla_overdue" ? "overdue" : queue === "sla_soon" ? "soon" : timing,
                  },
                  true,
                )
              }
            >
              {label}
            </button>
          ))}
        </div>
        {(linkedIds || queue === "verify_review" || queue === "resolve_review") && (
          <p className={styles.caseNotice} role="status">
            {linkedIds
              ? `Đang lọc ${linked?.size ?? 0} hồ sơ từ mục cập nhật.`
              : queue === "verify_review"
                ? "Đang xem hồ sơ chờ kiểm tra kết quả xác minh."
                : "Đang xem hồ sơ chờ xác nhận kết quả xử lý."}{" "}
            <button
              type="button"
              className={portal.more}
              onClick={() => update({ ids: null, queue: null, stage: null, focus: null }, true)}
            >
              Bỏ lọc nhóm này
            </button>
          </p>
        )}
        <div className={styles.caseFilterFields}>
          <label>
            Tìm hồ sơ
            <div className={portal.searchInputWrap}>
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => update({ search: event.target.value }, true)}
                placeholder="Mã, tiêu đề hoặc địa chỉ"
              />
            </div>
          </label>
          <label>
            Danh mục
            <select value={category} onChange={(event) => update({ category: event.target.value }, true)}>
              <option value="all">Tất cả danh mục</option>
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                <option value={key} key={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {locality !== ALL_DONG_NAI && (
            <label>
              Khu vực / Địa chỉ
              <select value={neighborhood} onChange={(event) => update({ neighborhood: event.target.value }, true)}>
                <option value="all">Tất cả</option>
                {Array.from(new Set(records.map((item) => item.neighborhood).filter(Boolean)))
                  .sort()
                  .map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <label>
            Thời hạn
            <select
              value={queue === "sla_overdue" ? "overdue" : queue === "sla_soon" ? "soon" : timing}
              onChange={(event) =>
                update(
                  { timing: event.target.value, ...(queue.startsWith("sla_") ? { queue: null } : {}) },
                  true,
                )
              }
            >
              <option value="all">Tất cả thời hạn</option>
              <option value="overdue">Quá hạn</option>
              <option value="soon">Sắp đến hạn</option>
              <option value="no-date">Chưa có hạn</option>
            </select>
          </label>
        </div>
      </section>

      <section className={portal.localPanel} aria-label="Danh sách hồ sơ phản ánh">
        <div className={styles.caseListHeader} ref={listStart}>
          <p role="status">
            <strong>{matching.length} hồ sơ</strong>
          </p>
          <label>
            Sắp xếp
            <select value={sort} onChange={(event) => update({ sort: event.target.value }, true)}>
              <option value="newest">Mới nhất</option>
              <option value="deadline">Thời hạn gần nhất</option>
            </select>
          </label>
        </div>
        {visible.length === 0 ? (
          <div className={styles.caseEmpty}>
            <Inbox size={26} aria-hidden="true" />
            <p>
              {!incidents
                ? "Đang tải hồ sơ…"
                : records.length
                  ? "Không có hồ sơ phù hợp với bộ lọc."
                  : "Chưa có hồ sơ ở địa bàn này."}
            </p>
          </div>
        ) : (
          <>
            <table className={styles.caseTable}>
              <caption className="sr-only">Hồ sơ theo giai đoạn, thời hạn và hành động tiếp theo</caption>
              <thead>
                <tr>
                  <th scope="col">Hồ sơ</th>
                  <th scope="col">Trạng thái / Phụ trách</th>
                  <th scope="col">Thời hạn</th>
                  <th scope="col">Xử lý nhanh</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((incident) => {
                  const href = caseDetailsHref(incident.id, listHref());
                  const deadline = formatCaseDeadline(incident, now);
                  const action = getCaseActionLabel(incident, now);
                  return (
                    <tr key={incident.id} id={`case-${incident.id}`} data-selected={id === incident.id}>
                      <th scope="row" className={styles.caseTableIdentity}>
                        <span className={styles.caseTags}>
                          <Link className={portal.lookupCodeBadge} href={href}>
                            {incident.code}
                          </Link>
                          <span className={portal.reportCategory}>
                            {incident.categoryLabel || CATEGORY_LABELS[incident.category]}
                          </span>
                          {locality === ALL_DONG_NAI && (
                            <span className={styles.caseLocality}>{wardLabelForIncident(incident)}</span>
                          )}
                        </span>
                        <Link className={styles.caseTableTitle} href={href}>
                          {incident.title}
                        </Link>
                        <p>{incident.address || incident.neighborhood}</p>
                      </th>
                      <td aria-label="Trạng thái và phụ trách">
                        <span className={portal.reportStatus} data-status={incident.status}>
                          {getCaseStageLabel(incident)}
                        </span>
                        <p>{personResponsible(incident)}</p>
                      </td>
                      <td aria-label="Thời hạn">
                        <strong
                          className={styles.caseDeadline}
                          data-tone={deadline.overdue ? "overdue" : deadline.soon ? "soon" : undefined}
                        >
                          <Clock size={14} aria-hidden="true" /> {deadline.text}
                        </strong>
                        {deadline.title && <p>{deadline.title}</p>}
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`${caseIsClosed(incident) ? portal.secondary : portal.primary} ${styles.caseRowAction}`}
                          aria-haspopup="dialog"
                          aria-expanded={selected?.id === incident.id}
                          onClick={() =>
                            update({
                              id: incident.id,
                              focus:
                                (linkedIds && focus) ||
                                (incident.stage === "verification_submitted"
                                  ? "verification"
                                  : action === "Cập nhật kết quả"
                                    ? "result-edit"
                                    : null),
                            })
                          }
                        >
                          {action}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <nav className={`${portal.reportPagination} ${styles.casePagination}`} aria-label="Phân trang hồ sơ">
              <p role="status">
                <span className={styles.casePageBadge}>
                  Trang {page} / {totalPages}
                </span>
                <span>
                  Hiển thị {offset + 1}–{offset + visible.length} trên {matching.length} hồ sơ
                </span>
              </p>
              {totalPages > 1 && (
                <div className={styles.casePageButtons}>
                  <button type="button" aria-label="Trang trước" disabled={page === 1} onClick={() => goToPage(page - 1)}>
                    <ChevronLeft size={16} aria-hidden="true" />
                    <span>Trước</span>
                  </button>
                  {pages.map((number, index) => (
                    <Fragment key={number}>
                      {index > 0 && number - pages[index - 1] > 1 && (
                        <span className={styles.casePageGap} aria-hidden="true">
                          …
                        </span>
                      )}
                      <button
                        type="button"
                        aria-label={`Trang ${number}`}
                        aria-current={page === number ? "page" : undefined}
                        onClick={() => goToPage(number)}
                      >
                        {number}
                      </button>
                    </Fragment>
                  ))}
                  <button
                    type="button"
                    aria-label="Trang sau"
                    disabled={page === totalPages}
                    onClick={() => goToPage(page + 1)}
                  >
                    <span>Sau</span>
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </div>
              )}
            </nav>
          </>
        )}
      </section>

      {selected && (
        <QuickCase
          key={selected.id}
          incident={selected}
          now={now}
          focus={focus}
          href={caseDetailsHref(selected.id, listHref())}
          close={() => update({ id: null, focus: linkedIds ? focus : null })}
        />
      )}
    </div>
  );
}

function QuickCase({
  incident: summaryIncident,
  now,
  focus,
  href,
  close,
}: {
  incident: Incident;
  now: number;
  focus: string | null;
  href: string;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [detailedIncident, setDetailedIncident] = useState<Incident>(summaryIncident);
  const incident = detailedIncident;
  const caseDirection = useCaseDirection(incident);
  const editResult = focus === "result-edit" || (focus === "resolution" && incident.stage === "work_accepted");
  const focusAction = focus === "intake" || focus === "assignment" || focus === "resolution" || focus === "result-edit";
  const [history, setHistory] = useState(focus === "progress");

  useEffect(() => {
    setDetailedIncident(summaryIncident);
  }, [summaryIncident]);

  useEffect(() => {
    let active = true;
    void staffService.getDetail(summaryIncident.code || summaryIncident.id).then((res) => {
      if (active && res.success) {
        setDetailedIncident(mapPublicIssueToIncident(res.data));
      }
    });
    return () => {
      active = false;
    };
  }, [summaryIncident.code, summaryIncident.id]);

  useEffect(() => {
    const panel = dialog.current;
    panel?.showModal();
    return () => panel?.close();
  }, []);

  useEffect(() => {
    const id =
      focus === "evidence" || focus === "verification" || focus === "feedback" || focus === "participation" || focus === "progress"
        ? `drawer-${focus}`
        : focusAction
          ? "case-actions"
          : "quick-case-title";
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(id) || document.getElementById("case-actions");
      if (focus === "evidence") {
        const evidence = target?.querySelector("details");
        if (evidence) evidence.open = true;
      }
      target?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [focus, focusAction]);

  return (
    <dialog
      ref={dialog}
      className={styles.caseQuick}
      aria-labelledby="quick-case-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) close();
      }}
    >
      <div className={styles.caseQuickContent}>
        <div className={styles.caseQuickHeader}>
          <div className="min-w-0">
            <p className={styles.casePhaseLabel}>Hồ sơ {incident.code}</p>
            <h2 id="quick-case-title" tabIndex={-1}>
              {incident.title}
            </h2>
          </div>
          <button type="button" onClick={close} aria-label="Đóng bảng xử lý nhanh">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <CaseLifecycle incident={incident} compact direction={caseDirection.direction} />
        <CaseActions
          incident={incident}
          now={now}
          compact
          detailsHref={href}
          editResult={editResult}
          {...caseDirection}
          onUpdated={(updated) => {
            if (updated) setDetailedIncident(updated);
          }}
        />
        <CaseEvidence
          incident={incident}
          compact
          onUpdated={(updated) => {
            if (updated) setDetailedIncident(updated);
          }}
        />
        {history ? (
          <CaseHistory incident={incident} />
        ) : (
          <button type="button" className={`${portal.more} justify-self-start`} onClick={() => setHistory(true)}>
            Xem lịch sử xử lý ({incident.auditLogs.length})
          </button>
        )}
        <div className={styles.caseQuickFooter}>
          <Link href={href} className={portal.secondary}>
            Mở hồ sơ đầy đủ
          </Link>
        </div>
      </div>
    </dialog>
  );
}

export default function AdminReportsPage() {
  return (
    <Suspense fallback={<p role="status">Đang tải hồ sơ…</p>}>
      <ProcessingCenter />
    </Suspense>
  );
}
