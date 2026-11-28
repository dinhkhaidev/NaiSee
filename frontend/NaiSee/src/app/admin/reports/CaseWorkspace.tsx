"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock, MapPin } from "lucide-react";
import portal from "@/app/home.module.css";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import { toBackendPriority } from "@/lib/api/domain.adapter";
import { mapPublicIssueToIncident } from "@/lib/api/issue.adapter";
import { CATEGORY_LABELS, DEFAULT_SLA_HOURS, formatOfficerAuditLog, getOfficerStageLabel } from "@/lib/incident-store";
import { buildOfficialResolutionTemplate, getDefaultResolutionBody } from "@/lib/official-response";
import { MAX_REPORT_PHOTO_BYTES, prepareReportPhoto } from "@/lib/report-photo";
import { getVolunteerAssignment, VERIFICATION_LABELS } from "@/lib/volunteer-task";
import { feedbackService } from "@/services/feedback.service";
import { issuesService, type NearbyIssueItemDto } from "@/services/issues.service";
import { mediaService } from "@/services/media.service";
import { staffService } from "@/services/staff.service";
import { verificationsService } from "@/services/verifications.service";
import type { Incident, WorkflowStage } from "@/types/incident";
import { useOfficerContext } from "../OfficerArea";
import styles from "../admin.module.css";
import {
  canChooseVerification,
  caseDetailsHref,
  casePhases,
  casePhotoCount,
  formatCaseDate,
  formatCaseDeadline,
  getCasePhase,
  type CasePhase,
} from "./case-workflow";

const priorities = { low: "Thấp", medium: "Thông thường", high: "Cao", critical: "Khẩn cấp" };
const caseStageLabels: Partial<Record<WorkflowStage, string>> = {
  verification_requested: "Chờ giao xác minh",
  volunteer_assigned: "Đang xác minh",
  verification_submitted: "Đã có kết quả xác minh",
  department_assigned: "Đã phân công",
  work_accepted: "Đang xử lý",
  resolution_submitted: "Chờ xác nhận kết quả",
  resolution_review: "Đang kiểm tra kết quả",
};

export function getCaseStageLabel(incident: Incident) {
  return caseStageLabels[incident.stage] ?? getOfficerStageLabel(incident);
}

export function CaseTitle({ incident, level = 2 }: { incident: Incident; level?: 1 | 2 }) {
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <div className={styles.caseTitle}>
      <div className={styles.caseTags}>
        <span className={portal.lookupCodeBadge}>{incident.code}</span>
        <span className={portal.reportCategory}>{incident.categoryLabel || CATEGORY_LABELS[incident.category]}</span>
        <span className={portal.reportStatus} data-status={incident.status}>
          {getCaseStageLabel(incident)}
        </span>
      </div>
      <Heading>{incident.title}</Heading>
      <p className={styles.caseLocation}>
        <MapPin size={16} aria-hidden="true" />
        {incident.address || incident.neighborhood}
      </p>
    </div>
  );
}

type CaseDirection = "verify" | "assign" | null;

export function useCaseDirection(incident?: Incident) {
  const [draft, setDraft] = useState<{ id: string; stage: Incident["stage"]; direction: CaseDirection }>();
  const direction = draft && draft.id === incident?.id && draft.stage === incident.stage ? draft.direction : null;
  function setDirection(next: CaseDirection) {
    if (incident) setDraft({ id: incident.id, stage: incident.stage, direction: next });
  }
  return { direction, setDirection };
}

function getDisplayPhase(incident: Incident, direction: CaseDirection): CasePhase {
  if (direction === "assign" && (incident.stage === "received" || incident.stage === "verification_submitted")) return 2;
  if (incident.stage === "received" && canChooseVerification(incident)) return 1;
  return getCasePhase(incident);
}

export function CaseLifecycle({
  incident,
  compact = false,
  direction,
}: {
  incident: Incident;
  compact?: boolean;
  direction: CaseDirection;
}) {
  const phase = getDisplayPhase(incident, direction);
  const verified =
    incident.stage === "verification_submitted" ||
    Boolean(incident.verification) ||
    incident.auditLogs.some(({ newStage }) => newStage === "verification_submitted");
  const finished = incident.stage === "completed" || incident.status === "resolved";
  const ended = incident.stage === "not_accepted";
  return (
    <ol className={`${styles.caseLifecycle} ${compact ? styles.caseLifecycleCompact : ""}`} aria-label="Vòng đời hồ sơ">
      {casePhases.map((label, index) => {
        const state =
          (ended && index > 0) || (index === 1 && phase > 1 && !verified)
            ? "skipped"
            : phase === index && !finished && !ended
              ? "current"
              : index < phase || finished || ended
                ? "done"
                : "pending";
        const caption =
          state === "skipped"
            ? ended
              ? "Không thực hiện"
              : incident.stage === "received" && direction === "assign"
                ? "Không cần xác minh"
                : "Không qua xác minh"
            : state === "done"
              ? ended
                ? "Đã kết thúc"
                : "Hoàn thành"
              : state === "current"
                ? incident.stage === "received" && !direction && index === 1
                  ? "Chọn hướng xử lý"
                  : "Hiện tại"
                : "Chưa thực hiện";
        return (
          <li key={label} data-state={state} aria-current={state === "current" ? "step" : undefined}>
            <span aria-hidden="true">{compact && state === "done" ? <Check size={13} /> : index + 1}</span>
            <div>
              <strong>{label}</strong>
              <small className={compact && (state === "pending" || state === "done") ? "sr-only" : undefined}>{caption}</small>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function CaseEvidence({
  incident,
  related = [],
  compact = false,
  listHref,
  onUpdated,
}: {
  incident: Incident;
  related?: Incident[];
  compact?: boolean;
  listHref?: string;
  onUpdated?: (updated?: Incident) => void;
}) {
  const { refresh } = useOfficerContext();
  const [image, setImage] = useState<{ src: string; label: string } | null>(null);
  const [nearbyDuplicates, setNearbyDuplicates] = useState<NearbyIssueItemDto[]>([]);
  const [selectedMergeCodes, setSelectedMergeCodes] = useState<string[]>([]);
  const [manualMergeCodes, setManualMergeCodes] = useState("");
  const [isMerging, setIsMerging] = useState(false);
  const [mergeMessage, setMergeMessage] = useState<{ text: string; error?: boolean } | null>(null);

  useEffect(() => {
    if (compact || incident.status === "resolved" || incident.isDuplicate) return;
    let active = true;
    void issuesService
      .getNearby({
        lat: incident.lat,
        lng: incident.lng,
        radiusMeters: 300,
        forDuplicateCheck: true,
        limit: 12,
      })
      .then((res) => {
        if (active && res.success) {
          setNearbyDuplicates(res.data.filter((cand) => cand.publicId !== incident.id && cand.status !== "RESOLVED"));
        }
      });
    return () => {
      active = false;
    };
  }, [compact, incident.id, incident.isDuplicate, incident.lat, incident.lng, incident.status]);

  async function handleMerge() {
    const manualList = manualMergeCodes
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const sourceIssuePublicIds = Array.from(new Set([...selectedMergeCodes, ...manualList]));
    if (sourceIssuePublicIds.length === 0) {
      setMergeMessage({ text: "Vui lòng chọn hoặc nhập ít nhất 1 mã hồ sơ cần gộp.", error: true });
      return;
    }
    setIsMerging(true);
    setMergeMessage(null);
    try {
      const res = await staffService.merge(incident.code || incident.id, { sourceIssuePublicIds });
      if (res.success) {
        const mapped = mapPublicIssueToIncident(res.data);
        setSelectedMergeCodes([]);
        setManualMergeCodes("");
        setMergeMessage({ text: `Đã gộp ${sourceIssuePublicIds.join(", ")} vào ${incident.code}.` });
        onUpdated?.(mapped);
        await refresh();
        window.dispatchEvent(new Event("naisee-staff-refresh"));
      } else {
        setMergeMessage({ text: res.error.message, error: true });
      }
    } finally {
      setIsMerging(false);
    }
  }

  const count = casePhotoCount(incident);
  const evidence = incident.supportEvidence?.filter(({ photo }) => photo).reverse() ?? [];
  function photo(src: string, label: string) {
    return (
      <button
        type="button"
        className={styles.casePhoto}
        onClick={() => setImage({ src, label })}
        aria-label={`Phóng to ${label.toLocaleLowerCase("vi-VN")}`}
      >
        <img src={src} alt={label} loading="lazy" />
      </button>
    );
  }
  const citizenPhotos = count ? (
    <ul className={styles.casePhotos}>
      {incident.imageUrl && (
        <li>
          {photo(incident.imageUrl, "Ảnh phản ánh ban đầu")}
          <strong>Ảnh phản ánh ban đầu</strong>
        </li>
      )}
      {evidence.map((item, index) => (
        <li key={`${item.submittedAt}-${index}`}>
          {photo(item.photo, "Ảnh bổ sung từ người dân")}
          <strong>Ảnh bổ sung</strong>
          <time dateTime={item.submittedAt}>{formatCaseDate(item.submittedAt)}</time>
          {item.note && <p>{item.note}</p>}
          {item.location?.address && <p>{item.location.address}</p>}
        </li>
      ))}
    </ul>
  ) : (
    <p>Chưa có ảnh từ người dân.</p>
  );
  const description = (
    <>
      <p>{incident.description || "Người gửi chưa bổ sung mô tả."}</p>
      {incident.supplement && (
        <p>
          <strong>Thông tin bổ sung của người dân</strong> · {incident.supplement.text}
        </p>
      )}
    </>
  );

  return (
    <div className={styles.caseEvidence}>
      {!compact && (
        <section className={portal.localPanel}>
          <h3>Thông tin phản ánh</h3>
          {description}
        </section>
      )}
      <section className={portal.localPanel} id="drawer-evidence" tabIndex={-1}>
        <h3>{compact ? "Nội dung và ảnh hiện trường" : `Bằng chứng từ người dân (${count} ảnh)`}</h3>
        {compact && description}
        {compact && count > 0 ? (
          <details>
            <summary>
              Xem {count} ảnh{evidence.length > 0 && ` · có ${evidence.length} ảnh bổ sung`}
            </summary>
            {citizenPhotos}
          </details>
        ) : (
          citizenPhotos
        )}
      </section>
      {!compact && (
        <section className={portal.localPanel}>
          <h3>Vị trí sự cố</h3>
          <p>{incident.address || incident.neighborhood}</p>
          {Number.isFinite(incident.lat) && Number.isFinite(incident.lng) && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${incident.lat},${incident.lng}`}
              className={portal.more}
              target="_blank"
              rel="noreferrer"
            >
              Xem trên Google Maps <ArrowRight size={15} aria-hidden="true" />
            </a>
          )}
        </section>
      )}
      {related.length > 0 && (
        <section className={portal.localPanel}>
          <h3>Phản ánh liên quan</h3>
          <ul>
            {related.map((item) => (
              <li key={item.id}>
                <Link className={portal.more} href={caseDetailsHref(item.id, listHref)}>
                  {item.code} · {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!compact && incident.status !== "resolved" && !incident.isDuplicate && (
        <section className={portal.localPanel}>
          <details>
            <summary className="font-semibold text-sm cursor-pointer">
              Gộp hồ sơ trùng lặp gần vị trí ({nearbyDuplicates.length})
            </summary>
            <div className="mt-3 space-y-2 text-xs">
              {nearbyDuplicates.map((cand) => (
                <label key={cand.publicId} className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedMergeCodes.includes(cand.publicId)}
                    onChange={(e) => {
                      setSelectedMergeCodes((prev) =>
                        e.target.checked ? [...prev, cand.publicId] : prev.filter((x) => x !== cand.publicId),
                      );
                    }}
                  />
                  <span>
                    <strong>{cand.code}</strong> · {cand.title} ({Math.round(cand.distanceMeters)} m)
                  </span>
                </label>
              ))}
              <input
                type="text"
                value={manualMergeCodes}
                onChange={(e) => setManualMergeCodes(e.target.value)}
                placeholder="Hoặc nhập mã HT-..., cách nhau dấu phẩy"
                className="w-full px-2.5 py-1.5 rounded-md border border-[var(--line)] bg-[var(--surface)]"
              />
              {mergeMessage && (
                <p className={mergeMessage.error ? styles.caseError : styles.caseNotice}>{mergeMessage.text}</p>
              )}
              <button
                type="button"
                className={portal.secondary}
                disabled={isMerging}
                onClick={() => void handleMerge()}
              >
                {isMerging ? "Đang gộp…" : "Gộp vào hồ sơ này"}
              </button>
            </div>
          </details>
        </section>
      )}
      <section className={portal.localPanel} id="drawer-participation" tabIndex={-1}>
        <h3>Ghi nhận từ cộng đồng</h3>
        <p>{incident.confirmationsCount} người đã ghi nhận sự cố này.</p>
      </section>
      {incident.verification && (
        <section className={portal.localPanel} id="drawer-verification" tabIndex={-1}>
          <h3>Kết quả xác minh hiện trường</h3>
          <p>
            <strong>{VERIFICATION_LABELS[incident.verification.result]}</strong> · {incident.verification.volunteerName}
          </p>
          <p>
            <time dateTime={incident.verification.submittedAt}>{formatCaseDate(incident.verification.submittedAt)}</time>
          </p>
          {incident.verification.notes && <p>{incident.verification.notes}</p>}
          {incident.verification.evidenceImageUrl && photo(incident.verification.evidenceImageUrl, "Ảnh xác minh hiện trường")}
        </section>
      )}
      {(incident.resolvedImageUrl || incident.officialResponse || (incident.feedback?.length ?? 0) > 0) && (
        <section className={portal.localPanel} id="drawer-feedback" tabIndex={-1}>
          <h3>Kết quả xử lý và phản hồi</h3>
          {incident.officialResponse && <p>{incident.officialResponse}</p>}
          {incident.resolvedImageUrl && photo(incident.resolvedImageUrl, "Ảnh sau xử lý")}
          {incident.feedback?.map((item) => (
            <div key={item.id} className={styles.caseFeedback}>
              <p>
                <strong>{item.isReopenRequest ? "Yêu cầu mở lại hồ sơ" : `Đánh giá hài lòng (${item.rating ?? 5}/5)`}</strong>
                {" · "}
                <time dateTime={item.submittedAt}>{formatCaseDate(item.submittedAt)}</time>
              </p>
              {item.reopenReason && <p>{item.reopenReason}</p>}
              {item.comment && <p>{item.comment}</p>}
              {item.review && (
                <p>
                  <strong>{item.review.accepted ? "Đã mở lại hồ sơ" : "Giữ nguyên kết quả"}</strong>
                  {item.review.note && ` · ${item.review.note}`}
                </p>
              )}
            </div>
          ))}
        </section>
      )}
      <ImageLightbox src={image?.src ?? null} alt={image?.label ?? "Ảnh hồ sơ"} caption={image?.label} onClose={() => setImage(null)} />
    </div>
  );
}

export function CaseHistory({ incident }: { incident: Incident }) {
  return (
    <section className={`${portal.localPanel} ${styles.caseAudit}`} aria-label="Lịch sử xử lý" id="drawer-progress" tabIndex={-1}>
      <h3>Lịch sử xử lý</h3>
      {incident.auditLogs.length ? (
        <ol className={styles.caseHistory}>
          {[...incident.auditLogs]
            .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
            .map((log) => {
              const { action, details } = formatOfficerAuditLog(log);
              return (
                <li key={log.id}>
                  <strong>{action}</strong>
                  <p>
                    <time dateTime={log.timestamp}>{formatCaseDate(log.timestamp)}</time> · {log.actorName}
                  </p>
                  <p>{details}</p>
                </li>
              );
            })}
        </ol>
      ) : (
        <p>Chưa có sự kiện xử lý.</p>
      )}
    </section>
  );
}

const actionTitles: Record<CasePhase, [string, string]> = {
  0: ["Tiếp nhận và phân loại", "Kiểm tra nội dung, vị trí và bằng chứng trước khi tiếp nhận."],
  1: ["Xác minh hiện trường", "Giao nhiệm vụ khi cần thêm căn cứ hoặc xem kết quả đã gửi."],
  2: ["Phân công đơn vị xử lý", "Chọn đơn vị phù hợp và đặt thời hạn xử lý."],
  3: ["Theo dõi xử lý", "Kiểm tra trách nhiệm, thời hạn và cập nhật kết quả khi có."],
  4: ["Xác nhận kết quả xử lý", "Đối chiếu ảnh, nội dung kết quả và phản hồi trước khi xác nhận."],
};

export function CaseActions({
  incident,
  now,
  compact = false,
  detailsHref,
  editResult = false,
  direction,
  setDirection,
  onUpdated,
}: {
  incident: Incident;
  now: number;
  compact?: boolean;
  detailsHref?: string;
  editResult?: boolean;
  direction: CaseDirection;
  setDirection: (next: CaseDirection) => void;
  onUpdated?: (updated?: Incident) => void;
}) {
  const { departments, refresh } = useOfficerContext();
  const phase = getDisplayPhase(incident, direction);
  const [choice, setChoice] = useState<"redispatch" | "result" | "supplement" | "reject" | "return" | null>(
    editResult ? "result" : null,
  );
  const [note, setNote] = useState("");
  const [deptId, setDeptId] = useState<string>(() => departments[0]?.publicId ?? "");
  const [hours, setHours] = useState(String(DEFAULT_SLA_HOURS[incident.category]));
  const [photo, setPhoto] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [reading, setReading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  useEffect(() => {
    if (!deptId && departments.length > 0) {
      setDeptId(departments[0].publicId);
    }
  }, [deptId, departments]);

  const { stage } = incident;
  const assignment = getVolunteerAssignment(incident);
  const departmentAssignment = incident.assignments.find(({ assigneeType }) => assigneeType === "department");
  const reopen = incident.feedback?.some(({ isReopenRequest, review }) => isReopenRequest && !review);
  const chooseDirection = stage === "received" && canChooseVerification(incident) && !direction;
  const waitingForVerification = stage === "verification_requested" || stage === "volunteer_assigned";
  const reviewVerification = stage === "verification_submitted" && direction !== "assign";
  const [title, description] = chooseDirection
    ? ["Hồ sơ đã đủ thông tin để phân công chưa?", "Xem ảnh, vị trí và mô tả rồi chọn cách xử lý."]
    : stage === "received" && direction === "verify"
      ? ["Giao nhiệm vụ xác minh", "Ghi rõ điều cần tình nguyện viên kiểm tra tại hiện trường."]
      : reviewVerification
        ? ["Xem kết quả xác minh", "Đối chiếu kết quả và bằng chứng trước khi chọn đơn vị xử lý."]
        : waitingForVerification && choice !== "redispatch"
          ? ["Chờ kết quả xác minh", "Kết quả sẽ xuất hiện tại đây sau khi tình nguyện viên gửi."]
          : stage === "not_accepted"
            ? ["Hồ sơ không tiếp nhận", "Xem lý do và thông tin đã ghi nhận."]
            : stage === "needs_information"
              ? ["Chờ người dân bổ sung", "Hồ sơ tiếp tục được xem xét khi người gửi cung cấp thêm thông tin."]
              : phase === 4 && stage === "completed"
                ? ["Kết quả đã xác nhận", "Kết quả xử lý đã được ghi nhận."]
                : actionTitles[phase];

  async function runApi(
    fn: () => Promise<{ success: boolean; data?: unknown; error?: { message: string } }>,
    successMsg: string,
    mapIssue = true,
  ) {
    if (submitting) return;
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fn();
      if (!res.success) {
        setMessage({
          text: res.error?.message || "Chưa lưu được. Hãy kiểm tra trạng thái hồ sơ và thông tin đã nhập.",
          error: true,
        });
        return;
      }
      setChoice(null);
      setNote("");
      setPhoto("");
      setPhotoFile(null);
      setMessage({ text: successMsg });
      if (mapIssue && res.data && typeof res.data === "object" && "publicId" in res.data && "category" in res.data) {
        onUpdated?.(mapPublicIssueToIncident(res.data as Parameters<typeof mapPublicIssueToIncident>[0]));
      } else {
        onUpdated?.();
      }
      await refresh();
      window.dispatchEvent(new Event("naisee-staff-refresh"));
    } catch {
      setMessage({ text: "Chưa lưu được thay đổi. Hãy thử lại.", error: true });
    } finally {
      setSubmitting(false);
    }
  }

  function choose(next: typeof choice) {
    setChoice(next);
    setNote("");
    setMessage(null);
  }

  function changeDirection(next: CaseDirection) {
    setDirection(next);
    setNote("");
    setMessage(null);
  }

  async function readPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > MAX_REPORT_PHOTO_BYTES) {
      setMessage({ text: "Hãy chọn ảnh dưới 10 MB.", error: true });
      return;
    }
    setReading(true);
    try {
      const prepared = await prepareReportPhoto(file);
      setPhoto(prepared.dataUrl);
      setPhotoFile(new File([prepared.jpeg], file.name || "after.jpg", { type: "image/jpeg" }));
      setMessage(null);
    } catch {
      setMessage({ text: "Chưa đọc được ảnh. Hãy chọn ảnh khác.", error: true });
    } finally {
      setReading(false);
    }
  }

  const issueKey = incident.code || incident.id;
  const showDispatch = canChooseVerification(incident) && ((stage === "received" && direction === "verify") || (waitingForVerification && choice === "redispatch"));
  const showAssignment = phase === 2;
  const editingResult = stage === "work_accepted" && choice === "result";
  const reviewingResult = stage === "resolution_submitted" || stage === "resolution_review";
  const deadline = formatCaseDeadline(incident, now);
  const confirmingReopen = stage === "completed" && reopen;
  const officialTemplate = buildOfficialResolutionTemplate({
    wardName: incident.neighborhood,
    departmentName: incident.assignedUnit,
    issueCode: incident.code,
    issueTitle: incident.title,
    body: getDefaultResolutionBody(incident.category),
  });
  const noteField = (label: string, rows = 3, placeholder?: string) => (
    <label>
      {label}
      <textarea
        rows={rows}
        value={note}
        placeholder={placeholder}
        onChange={(event) => setNote(event.target.value)}
      />
    </label>
  );

  return (
    <section
      id="case-actions"
      tabIndex={-1}
      className={`${portal.localPanel} ${styles.caseAction} ${compact ? styles.caseActionCompact : ""}`}
      aria-label="Công việc hiện tại"
    >
      {!compact && <p className={styles.casePhaseLabel}>Giai đoạn {phase + 1} · {casePhases[phase]}</p>}
      <h3>{title}</h3>
      <p>{description}</p>
      {message && (
        <p className={message.error ? styles.caseError : styles.caseNotice} role={message.error ? "alert" : "status"}>
          {message.text}
        </p>
      )}

      {phase === 0 && !compact && (
        <dl className={styles.caseFacts}>
          <div>
            <dt>Danh mục người dân chọn</dt>
            <dd>{incident.categoryLabel || CATEGORY_LABELS[incident.category]}</dd>
          </div>
          <div>
            <dt>Mức độ ưu tiên</dt>
            <dd>{priorities[incident.severity]}</dd>
          </div>
        </dl>
      )}
      {phase === 0 && compact && <p><strong>Mức độ ưu tiên</strong> · {priorities[incident.severity]}</p>}
      {phase === 0 && incident.intakeNote && <p className={styles.caseNotice}>{incident.intakeNote}</p>}
      {stage === "unassigned" && !choice && (
        <div className={styles.caseButtons}>
          <button
            className={portal.primary}
            type="button"
            disabled={submitting}
            onClick={() =>
              void runApi(
                () => staffService.triage(issueKey, { priority: toBackendPriority(incident.severity) }),
                "Đã tiếp nhận hồ sơ.",
              )
            }
          >
            Tiếp nhận hồ sơ
          </button>
          <button className={portal.secondary} type="button" disabled={submitting} onClick={() => choose("supplement")}>
            Yêu cầu bổ sung
          </button>
          {compact && detailsHref ? (
            <Link className={portal.more} href={detailsHref + "#case-actions"}>
              Hướng xử lý khác
            </Link>
          ) : (
            <button className={portal.more} type="button" disabled={submitting} onClick={() => choose("reject")}>
              Không tiếp nhận
            </button>
          )}
        </div>
      )}
      {(choice === "supplement" || choice === "reject") && (
        <>
          {noteField(choice === "supplement" ? "Nội dung cần người dân bổ sung" : "Lý do không tiếp nhận")}
          <div className={styles.caseButtons}>
            <button
              className={portal.primary}
              type="button"
              disabled={!note.trim() || submitting}
              onClick={() =>
                void runApi(
                  () =>
                    choice === "supplement"
                      ? staffService.triage(issueKey, { needsInformation: true, intakeNote: note.trim() })
                      : staffService.reject(issueKey, { rejectionReason: note.trim() }),
                  choice === "supplement" ? "Đã gửi yêu cầu bổ sung." : "Đã lưu lý do không tiếp nhận.",
                )
              }
            >
              {choice === "supplement" ? "Gửi yêu cầu bổ sung" : "Xác nhận không tiếp nhận"}
            </button>
            <button className={portal.more} type="button" onClick={() => choose(null)}>
              Quay lại
            </button>
          </div>
        </>
      )}

      {!incident.publicReview?.verified && stage !== "not_accepted" && stage !== "unassigned" && (
        <button
          className={portal.secondary}
          type="button"
          disabled={submitting}
          onClick={() =>
            void runApi(
              () => staffService.updatePublicReview(issueKey, { verified: true }),
              "Đã duyệt công khai hồ sơ lên bản đồ cộng đồng.",
            )
          }
        >
          Duyệt công khai lên bản đồ
        </button>
      )}

      {chooseDirection && (
        <div className={styles.caseButtons}>
          <button className={portal.primary} type="button" onClick={() => changeDirection("assign")}>
            Đủ thông tin, chuyển phân công
          </button>
          <button className={portal.secondary} type="button" onClick={() => changeDirection("verify")}>
            Cần xác minh
          </button>
        </div>
      )}

      {(waitingForVerification || reviewVerification) && (
        <div className={styles.caseNotice}>
          <p>
            <strong>Phụ trách xác minh</strong> ·{" "}
            {incident.assignedVolunteerName || assignment?.assigneeName || "Đang mở cho đội Tình nguyện viên"}
          </p>
          <p>
            <strong>Hạn xác minh</strong> ·{" "}
            {assignment?.deadlineAt ? formatCaseDate(assignment.deadlineAt) : "Theo SLA nhiệm vụ"}
          </p>
          {assignment?.notes && (
            <p>
              <strong>Yêu cầu đã giao</strong> · {assignment.notes}
            </p>
          )}
        </div>
      )}

      {showDispatch && (
        <>
          {noteField("Yêu cầu xác minh")}
          <div className={styles.caseButtons}>
            <button
              className={portal.primary}
              type="button"
              disabled={!note.trim() || submitting}
              onClick={() =>
                void runApi(
                  () =>
                    verificationsService.requestForIssue(issueKey, {
                      instruction: note.trim(),
                      slaHours: 24,
                    }),
                  "Đã gửi yêu cầu xác minh tới đội Tình nguyện viên.",
                  false,
                )
              }
            >
              Giao nhiệm vụ xác minh
            </button>
            {direction === "verify" && (
              <button className={portal.more} type="button" onClick={() => changeDirection(null)}>
                Đổi hướng xử lý
              </button>
            )}
            {choice === "redispatch" && (
              <button className={portal.more} type="button" onClick={() => choose(null)}>
                Hủy giao lại
              </button>
            )}
          </div>
        </>
      )}

      {reviewVerification && (
        <>
          {incident.verification && (
            <p>
              <strong>Kết luận</strong> · {VERIFICATION_LABELS[incident.verification.result]}
            </p>
          )}
          <div className={styles.caseButtons}>
            <button className={portal.primary} type="button" onClick={() => changeDirection("assign")}>
              Tiếp tục phân công
            </button>
            {incident.verification && (
              <button
                className={portal.more}
                type="button"
                onClick={() => document.getElementById("drawer-verification")?.focus()}
              >
                Xem bằng chứng xác minh
              </button>
            )}
          </div>
        </>
      )}

      {showAssignment && (
        <>
          <p className={styles.caseNotice}>Danh mục · {incident.categoryLabel || CATEGORY_LABELS[incident.category]}</p>
          <label>
            Đơn vị phụ trách
            <select value={deptId} onChange={(event) => setDeptId(event.target.value)}>
              <option value="">Chọn đơn vị xử lý</option>
              {departments.map((d) => (
                <option key={d.publicId} value={d.publicId}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Thời hạn xử lý (giờ)
            <input type="number" min={1} max={168} value={hours} onChange={(event) => setHours(event.target.value)} />
          </label>
          {noteField("Yêu cầu xử lý (nếu có)")}
          <div className={styles.caseButtons}>
            <button
              className={portal.primary}
              type="button"
              disabled={!deptId || !Number.isInteger(Number(hours)) || Number(hours) < 1 || Number(hours) > 168 || submitting}
              onClick={() =>
                void runApi(
                  () =>
                    staffService.assign(issueKey, {
                      departmentPublicId: deptId,
                      slaHours: Number(hours),
                      note: note.trim() || undefined,
                    }),
                  "Đã phân công đơn vị xử lý.",
                )
              }
            >
              Xác nhận phân công
            </button>
            {direction === "assign" && (
              <button className={portal.more} type="button" onClick={() => changeDirection(null)}>
                {stage === "verification_submitted" ? "Quay lại kết quả xác minh" : "Đổi hướng xử lý"}
              </button>
            )}
          </div>
        </>
      )}

      {phase === 3 && (
        <>
          <p>
            <strong>Đơn vị phụ trách</strong> · {incident.assignedUnit || "Chưa ghi nhận"}
          </p>
          {departmentAssignment?.notes && (
            <p>
              <strong>Yêu cầu đã giao</strong> · {departmentAssignment.notes}
            </p>
          )}
          <p className={styles.caseLocation}>
            <Clock size={16} aria-hidden="true" />
            <span>
              {deadline.title} · {deadline.text}
            </span>
          </p>
          {stage === "department_assigned" && (
            <button
              className={portal.primary}
              type="button"
              disabled={submitting}
              onClick={() =>
                void runApi(
                  () => staffService.updateProgress(issueKey, { stage: "work_accepted" }),
                  "Đã ghi nhận đơn vị bắt đầu xử lý.",
                )
              }
            >
              Ghi nhận bắt đầu xử lý
            </button>
          )}
          {stage === "work_accepted" && !editingResult && (
            <button className={portal.primary} type="button" onClick={() => choose("result")}>
              Cập nhật kết quả
            </button>
          )}
        </>
      )}

      {editingResult && (
        <>
          {noteField("Nội dung kết quả xử lý")}
          <label>
            Ảnh sau xử lý
            <input type="file" accept="image/*" onChange={readPhoto} disabled={reading || submitting} />
          </label>
          {reading && <p role="status">Đang chuẩn bị ảnh…</p>}
          {photo && <img className={styles.caseResultPreview} src={photo} alt="Xem trước ảnh sau xử lý" />}
          <div className={styles.caseButtons}>
            <button
              className={portal.primary}
              type="button"
              disabled={!note.trim() || !photoFile || reading || submitting}
              onClick={() =>
                void runApi(async () => {
                  const uploadRes = await mediaService.upload(photoFile!, "AFTER");
                  if (!uploadRes.success) return uploadRes;
                  return staffService.updateProgress(issueKey, {
                    stage: "resolution_submitted",
                    note: note.trim(),
                    imageUrls: [uploadRes.data.url],
                  });
                }, "Đã gửi kết quả để cán bộ xác nhận.")
              }
            >
              Gửi kết quả xử lý
            </button>
            <button
              className={portal.more}
              type="button"
              onClick={() => {
                choose(null);
                setPhoto("");
                setPhotoFile(null);
              }}
            >
              Quay lại
            </button>
          </div>
        </>
      )}

      {reviewingResult && (
        <>
          {!incident.resolvedImageUrl && choice !== "return" && (
            <>
              <label>
                Ảnh sau xử lý (bắt buộc để nghiệm thu)
                <input type="file" accept="image/*" onChange={readPhoto} disabled={reading || submitting} />
              </label>
              {photo && <img className={styles.caseResultPreview} src={photo} alt="Xem trước ảnh nghiệm thu" />}
            </>
          )}
          {choice === "return"
            ? noteField("Lý do cần xử lý lại")
            : (
              <>
                {noteField(
                  "Nội dung phản hồi gửi người dân (tự động đóng khung mẫu UBND nếu để trống hoặc nhập ngắn gọn)",
                  6,
                  officialTemplate,
                )}
                <div>
                  <button
                    className={portal.more}
                    type="button"
                    disabled={submitting}
                    onClick={() => setNote(officialTemplate)}
                  >
                    Điền sẵn mẫu phản hồi UBND {incident.neighborhood || "Phường"}
                  </button>
                </div>
              </>
            )}
          <div className={styles.caseButtons}>
            {choice === "return" ? (
              <button
                className={portal.primary}
                type="button"
                disabled={!note.trim() || submitting}
                onClick={() =>
                  void runApi(
                    () => staffService.updateProgress(issueKey, { stage: "work_accepted", note: note.trim() }),
                    "Đã gửi yêu cầu xử lý lại.",
                  )
                }
              >
                Gửi yêu cầu xử lý lại
              </button>
            ) : (
              <button
                className={portal.primary}
                type="button"
                disabled={(!incident.resolvedImageUrl && !photoFile) || incident.isDuplicate || submitting}
                onClick={() =>
                  void runApi(async () => {
                    let afterUrls = incident.resolvedImageUrl ? [incident.resolvedImageUrl] : [];
                    if (photoFile) {
                      const up = await mediaService.upload(photoFile, "AFTER");
                      if (!up.success) return up;
                      afterUrls = [up.data.url];
                    }
                    return staffService.resolve(issueKey, {
                      resolutionNote: note.trim() || officialTemplate,
                      imageUrls: afterUrls,
                    });
                  }, "Đã xác nhận và công khai kết quả.")
                }
              >
                Xác nhận và công khai kết quả
              </button>
            )}
            <button
              className={portal.more}
              type="button"
              onClick={() => choose(choice === "return" ? null : "return")}
            >
              {choice === "return" ? "Quay lại" : "Yêu cầu xử lý lại"}
            </button>
          </div>
        </>
      )}

      {confirmingReopen && (
        <>
          {noteField("Ghi chú về yêu cầu mở lại")}
          <div className={styles.caseButtons}>
            <button
              className={portal.primary}
              type="button"
              disabled={submitting}
              onClick={() =>
                void runApi(
                  () =>
                    feedbackService.review(issueKey, {
                      reviewStatus: "REOPENED",
                      reviewNote: note.trim() || undefined,
                      slaHours: 48,
                    }),
                  "Đã mở lại hồ sơ để xử lý tiếp.",
                )
              }
            >
              Mở lại hồ sơ
            </button>
            <button
              className={portal.secondary}
              type="button"
              disabled={submitting}
              onClick={() =>
                void runApi(
                  () =>
                    feedbackService.review(issueKey, {
                      reviewStatus: "ACKNOWLEDGED",
                      reviewNote: note.trim() || "Đã ghi nhận phản hồi và giữ nguyên kết quả.",
                    }),
                  "Đã giữ nguyên kết quả xử lý.",
                )
              }
            >
              Giữ nguyên kết quả
            </button>
          </div>
        </>
      )}
    </section>
  );
}
