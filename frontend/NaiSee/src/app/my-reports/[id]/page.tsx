"use client";

import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, MapPin, Star } from "lucide-react";
import { mapPublicIssueToIncident } from "@/lib/api/issue.adapter";
import { useAuth } from "@/lib/auth-context";
import { formatOfficialResponseForDisplay } from "@/lib/official-response";
import {
  formatReportDate as formatDate,
  getAdditionalSupportCount,
  getReportProgress,
  getReportTimeline,
  REPORT_PROGRESS_LABELS,
} from "@/lib/report-progress";
import { feedbackService } from "@/services/feedback.service";
import { issuesService } from "@/services/issues.service";
import type { Incident } from "@/types/incident";
import { IssuePhotoContribution } from "./IssuePhotoContribution";
import styles from "../../home.module.css";

const LocationMap = dynamic(
  () => import("@/components/map/ReportLocationMap").then((module) => module.ReportLocationMap),
  { ssr: false, loading: () => <p>Đang tải bản đồ…</p> },
);

export default function MyReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { guestSessionId, isLargeTextMode } = useAuth();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    const res = await issuesService.getDetail(id);
    if (res.success) {
      setIncident(mapPublicIssueToIncident(res.data));
      setLoadError(null);
    } else {
      setIncident(null);
      setLoadError(res.error.message);
    }
    setLoaded(true);
  }, [id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  return (
    <div className={styles.home} data-large={isLargeTextMode}>
      <main className={`${styles.container} ${styles.explore} ${styles.myDetailPage}`}>
        <Link href="/my-reports" className={styles.more}>
          <ArrowLeft size={17} aria-hidden="true" /> Phản ánh của tôi
        </Link>
        {incident ? (
          <ReportDetail
            key={incident.id}
            incident={incident}
            session={guestSessionId}
            onUpdated={(updated) => setIncident(updated)}
          />
        ) : (
          <section className={styles.localPanel}>
            <h1>
              {!loaded
                ? "Đang tải phản ánh…"
                : loadError || "Không tìm thấy hồ sơ trong danh sách của bạn"}
            </h1>
          </section>
        )}
      </main>
    </div>
  );
}

function ReportDetail({
  incident,
  session,
  onUpdated,
}: {
  incident: Incident;
  session: string;
  onUpdated: (updated: Incident) => void;
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [supplement, setSupplement] = useState("");
  const [isSendingSupplement, setIsSendingSupplement] = useState(false);
  const [isSendingFeedback, setIsSendingFeedback] = useState(false);

  const resolved =
    incident.status === "resolved" ||
    (incident.status === "reopened" && Boolean(incident.resolvedAt));
  const supportCount = getAdditionalSupportCount(incident.confirmationsCount);
  const current = getReportProgress(incident);
  const progress = getReportTimeline(incident);
  const nextAction = ({
    waiting: "Cán bộ phường sẽ kiểm tra phản ánh của bạn.",
    received: "Cán bộ sẽ xem thông tin để quyết định có cần xác minh hiện trường hay có thể giao xử lý ngay.",
    verifying: "Phường đang kiểm tra vị trí và tình trạng sự cố.",
    assigned: incident.assignedUnit
      ? `Đang chờ ${incident.assignedUnit} bắt đầu xử lý.`
      : "Đang chờ đơn vị được giao bắt đầu xử lý.",
    working: "Đơn vị phụ trách sẽ cập nhật kết quả sau khi làm xong.",
    reviewing: "Đơn vị đã gửi kết quả. Cán bộ đang kiểm tra trước khi công bố.",
    resolved: "Bạn có thể xem kết quả và gửi đánh giá bên dưới.",
    needs_information: "Bạn cần gửi thêm thông tin theo yêu cầu của cán bộ để hồ sơ được xem xét tiếp.",
    not_accepted: "Hồ sơ đã dừng ở bước này. Bạn có thể đọc lý do bên dưới.",
  } satisfies Record<typeof current, string>)[current];
  const reopenedAt =
    incident.auditLogs?.find(
      (event) => event.action === "REOPENED" || event.action === "MỞ LẠI PHẢN ÁNH",
    )?.timestamp ?? "";
  const currentFeedback = incident.feedback?.filter((item) => item.submittedAt > reopenedAt);
  const submittedRating = currentFeedback?.find((item) => !item.isReopenRequest);
  const reopenRequest = currentFeedback?.find((item) => item.isReopenRequest);
  const hasLocation = Number.isFinite(incident.lat) && Number.isFinite(incident.lng);

  async function submitSupplement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = supplement.trim();
    if (!trimmed) return;
    setIsSendingSupplement(true);
    setError("");
    try {
      const res = await issuesService.supplement(incident.code, trimmed);
      if (res.success) {
        onUpdated(mapPublicIssueToIncident(res.data));
        setSupplement("");
      } else {
        setError(res.error.message);
      }
    } finally {
      setIsSendingSupplement(false);
    }
  }

  async function submitRating(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rating) {
      setError("Chọn số sao trước khi gửi đánh giá.");
      return;
    }
    setIsSendingFeedback(true);
    setError("");
    try {
      const res = await feedbackService.submit(incident.code, {
        isSatisfied: true,
        rating,
        comment: comment.trim() || undefined,
      });
      if (res.success) {
        onUpdated(mapPublicIssueToIncident(res.data));
        setComment("");
      } else {
        setError(res.error.message);
      }
    } finally {
      setIsSendingFeedback(false);
    }
  }

  async function submitReopen(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setError("Nhập lý do bạn muốn phường xem lại.");
      return;
    }
    setIsSendingFeedback(true);
    setError("");
    try {
      const res = await feedbackService.submit(incident.code, {
        isSatisfied: false,
        rating: 2,
        reason: trimmed,
      });
      if (res.success) {
        onUpdated(mapPublicIssueToIncident(res.data));
        setReason("");
      } else {
        setError(res.error.message);
      }
    } finally {
      setIsSendingFeedback(false);
    }
  }

  return (
    <>
      <header className={`${styles.localPanel} ${styles.myDetailIntro}`}>
        <div className={styles.detailMeta}>
          <strong>{incident.categoryLabel}</strong>
          <span className={styles.reportStatus} data-status={incident.status}>
            {REPORT_PROGRESS_LABELS[current]}
          </span>
          <span>{incident.code}</span>
        </div>
        <h1>{incident.title}</h1>
        <div className={styles.detailMeta}>
          <time dateTime={incident.createdAt}>Gửi lúc {formatDate(incident.createdAt)}</time>
          <span className={styles.address}>
            <MapPin size={15} aria-hidden="true" /> {incident.address}
          </span>
        </div>
        {incident.assignedUnit && (
          <dl className={styles.detailFacts}>
            <div>
              <dt>Đơn vị phụ trách</dt>
              <dd>{incident.assignedUnit}</dd>
            </div>
          </dl>
        )}
      </header>

      <div className={styles.myDetailGrid}>
        <div className={styles.myDetailSections}>
          <IssuePhotoContribution incident={incident} session={session} onUpdated={onUpdated} />
          <details className={`${styles.localPanel} ${styles.reportFilterDetails} ${styles.myDetailDisclosure}`}>
            <summary>Xem nội dung và ảnh đã gửi</summary>
            {incident.imageUrl && <ReportPhoto src={incident.imageUrl} label="Ảnh hiện trường khi gửi" />}
            <p className={styles.myDetailText}>{incident.description}</p>
            {supportCount > 0 && (
              <span className={styles.reportSupport}>
                <strong>{supportCount}</strong> người cũng gặp sự cố này
              </span>
            )}
          </details>

          <section className={styles.localPanel}>
            <h2>Tiến trình xử lý</h2>
            <ol className={styles.myDetailTimeline} role="list">
              {progress.map(({ label, date, responsibility, state }, index) => (
                <li
                  key={`${label}-${index}`}
                  data-state={state}
                  aria-current={state === "current" ? "step" : undefined}
                >
                  <div className={styles.myDetailStep}>
                    {state === "current" && <span className={styles.myDetailCurrent}>Bước hiện tại</span>}
                    <strong>{label}</strong>
                    {(date || state !== "current") && (
                      <span className={styles.myDetailStepMeta}>
                        {formatDate(date) && <time dateTime={date}>{formatDate(date)}</time>}
                        {state !== "current" && <span>{responsibility}</span>}
                      </span>
                    )}
                    {state === "current" && <p>{nextAction}</p>}
                  </div>
                </li>
              ))}
            </ol>
            <dl className={styles.detailFacts}>
              {!resolved && incident.assignedUnit && formatDate(incident.deadlineAt) && (
                <div>
                  <dt>Hạn xử lý</dt>
                  <dd>
                    <time dateTime={incident.deadlineAt}>{formatDate(incident.deadlineAt)}</time>
                  </dd>
                </div>
              )}
            </dl>
            {(current === "not_accepted" || current === "needs_information") && incident.intakeNote && (
              <p>{incident.intakeNote}</p>
            )}
            {current === "needs_information" && (
              <form className={styles.myDetailForm} onSubmit={submitSupplement}>
                <label>
                  Thông tin bổ sung
                  <textarea
                    rows={3}
                    required
                    value={supplement}
                    onChange={(event) => setSupplement(event.target.value)}
                  />
                </label>
                <button className={styles.primary} type="submit" disabled={isSendingSupplement}>
                  {isSendingSupplement ? "Đang gửi..." : "Gửi thông tin bổ sung"}
                </button>
                {error && <p role="alert">{error}</p>}
              </form>
            )}
            {incident.supplement && <p>Thông tin đã bổ sung · {incident.supplement.text}</p>}
          </section>

          {resolved && (
            <section className={styles.localPanel}>
              <h2>Kết quả xử lý</h2>
              <div className={styles.officialResponseBox}>
                <p className={styles.myDetailText}>
                  {formatOfficialResponseForDisplay(incident)}
                </p>
              </div>
              {incident.resolvedImageUrl && (
                <ReportPhoto src={incident.resolvedImageUrl} label="Ảnh sau xử lý" />
              )}
              <div className={styles.myDetailFeedback}>
                {submittedRating ? (
                  <p role="status">
                    Bạn đã gửi đánh giá{submittedRating.rating ? ` ${submittedRating.rating}/5 sao` : ""}.
                  </p>
                ) : (
                  <details className={styles.reportFilterDetails}>
                    <summary>Đánh giá kết quả</summary>
                    <form className={styles.myDetailForm} onSubmit={submitRating}>
                      <fieldset>
                        <legend>Mức độ hài lòng</legend>
                        <div className={styles.myDetailStars}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              aria-label={`${star} sao`}
                              aria-pressed={rating === star}
                              onClick={() => {
                                setRating(star);
                                setError("");
                              }}
                            >
                              <Star
                                size={22}
                                fill={star <= rating ? "currentColor" : "none"}
                                aria-hidden="true"
                              />
                            </button>
                          ))}
                        </div>
                      </fieldset>
                      <label>
                        Nhận xét (không bắt buộc)
                        <textarea
                          value={comment}
                          onChange={(event) => setComment(event.target.value)}
                          rows={3}
                        />
                      </label>
                      <button className={styles.primary} type="submit" disabled={isSendingFeedback}>
                        {isSendingFeedback ? "Đang gửi..." : "Gửi đánh giá"}
                      </button>
                    </form>
                  </details>
                )}
                {reopenRequest ? (
                  <p role="status">
                    {reopenRequest.review
                      ? `Phường giữ kết quả hiện tại. ${reopenRequest.review.note ?? ""}`
                      : "Bạn đã gửi yêu cầu xem lại."}
                  </p>
                ) : (
                  <details className={styles.reportFilterDetails}>
                    <summary>Yêu cầu xem lại</summary>
                    <form className={styles.myDetailForm} onSubmit={submitReopen}>
                      <label>
                        Lý do muốn xem lại
                        <textarea
                          value={reason}
                          onChange={(event) => setReason(event.target.value)}
                          rows={3}
                          required
                        />
                      </label>
                      <button className={styles.secondary} type="submit" disabled={isSendingFeedback}>
                        {isSendingFeedback ? "Đang gửi..." : "Gửi yêu cầu"}
                      </button>
                    </form>
                  </details>
                )}
                {error && <p role="alert">{error}</p>}
              </div>
            </section>
          )}
        </div>
        <aside className={`${styles.localPanel} ${styles.myDetailLocation}`}>
          <h2>Vị trí phản ánh</h2>
          <p>{incident.address}</p>
          {hasLocation && <LocationMap lat={incident.lat} lng={incident.lng} />}
        </aside>
      </div>
    </>
  );
}

function ReportPhoto({ src, label }: { src: string; label: string }) {
  return (
    <figure className={styles.myDetailFigure}>
      <div className={styles.detailPhoto}>
        <Image src={src} alt={label} fill sizes="(max-width: 760px) 100vw, 760px" unoptimized />
      </div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}
