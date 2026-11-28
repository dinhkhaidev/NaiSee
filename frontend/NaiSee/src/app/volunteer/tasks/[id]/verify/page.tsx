"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  ImagePlus,
  MapPin,
  Send,
  Trash2,
} from "lucide-react";
import { toBackendVerificationOutcome } from "@/lib/api/domain.adapter";
import { mapVerificationTaskToIncident } from "@/lib/api/issue.adapter";
import { useAuth } from "@/lib/auth-context";
import { MAX_REPORT_PHOTO_BYTES, prepareReportPhoto } from "@/lib/report-photo";
import { VERIFICATION_LABELS } from "@/lib/volunteer-task";
import { mediaService } from "@/services/media.service";
import {
  verificationsService,
  type VerificationTaskDto,
} from "@/services/verifications.service";
import type { Incident, VerificationResult } from "@/types/incident";
import portal from "@/app/home.module.css";
import styles from "@/app/volunteer/volunteer.module.css";
import { formatTaskDeadline } from "@/app/volunteer/VolunteerTaskDetails";

const results: readonly VerificationResult[] = [
  "still_exists",
  "already_resolved",
  "not_found_or_unclear",
];

type Draft = {
  result: VerificationResult | "";
  notes: string;
  photo: string;
  withoutPhoto: boolean;
};

function readDraft(key: string): Draft {
  const empty: Draft = { result: "", notes: "", photo: "", withoutPhoto: false };
  try {
    const stored = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (!stored) return empty;
    return {
      result: results.includes(stored.result) ? stored.result : "",
      notes: typeof stored.notes === "string" ? stored.notes : "",
      photo:
        typeof stored.photo === "string" && stored.photo.startsWith("data:image/jpeg;")
          ? stored.photo
          : "",
      withoutPhoto: stored.withoutPhoto === true,
    };
  } catch {
    return empty;
  }
}

function VerificationForm({
  task,
  incident,
  onSubmitted,
}: {
  task: VerificationTaskDto;
  incident: Incident;
  onSubmitted: (updated: VerificationTaskDto) => void;
}) {
  const { user } = useAuth();
  const key = `naisee-verification-draft:${user.id}:${task.publicId}`;
  const [draft, setDraft] = useState(() => readDraft(key));
  const [photoError, setPhotoError] = useState("");
  const [error, setError] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const activeSubmission = useRef(false);
  const camera = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const needsReason =
    draft.result === "not_found_or_unclear" || (!draft.photo && draft.withoutPhoto);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {},
      );
    }
  }, []);

  useEffect(() => {
    if (activeSubmission.current) return;
    try {
      sessionStorage.setItem(key, JSON.stringify(draft));
    } catch {
      /* Keep current draft in memory. */
    }
  }, [draft, key]);

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setPhotoError("");
    if (!file.type.startsWith("image/") || file.size > MAX_REPORT_PHOTO_BYTES) {
      setPhotoError("Hãy chọn một ảnh dưới 10 MB.");
      return;
    }
    setPreparing(true);
    try {
      const { dataUrl } = await prepareReportPhoto(file);
      setDraft((previous) => ({ ...previous, photo: dataUrl, withoutPhoto: false }));
    } catch {
      setPhotoError("Chưa đọc được ảnh. Hãy thử ảnh khác.");
    } finally {
      setPreparing(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (activeSubmission.current || preparing) return;
    if (!draft.result) {
      setError("Hãy chọn hiện trạng bạn quan sát được.");
      return;
    }
    if (!draft.photo && !draft.withoutPhoto) {
      setError("Hãy thêm ảnh hiện trường hoặc chọn mục không thể chụp ảnh an toàn.");
      return;
    }
    if (needsReason && !draft.notes.trim()) {
      setError("Hãy ghi lý do để cán bộ biết bạn đã quan sát được gì.");
      return;
    }
    if (!navigator.onLine) {
      setError("Thiết bị đang ngoại tuyến. Bản nháp vẫn ở đây. Hãy gửi lại khi có kết nối.");
      return;
    }

    activeSubmission.current = true;
    setSubmitting(true);
    setError("");
    try {
      let imageUrls: string[] = [];
      if (draft.photo) {
        const blob = await (await fetch(draft.photo)).blob();
        const file = new File([blob], "verification.jpg", { type: "image/jpeg" });
        const uploadRes = await mediaService.upload(file, "VERIFICATION");
        if (!uploadRes.success) {
          setError(`Chưa tải được ảnh lên máy chủ: ${uploadRes.error.message}`);
          return;
        }
        imageUrls = [uploadRes.data.url];
      }

      const res = await verificationsService.submitTask(task.publicId, {
        outcome: toBackendVerificationOutcome(draft.result),
        verifiedLatitude: coords?.lat ?? incident.lat,
        verifiedLongitude: coords?.lng ?? incident.lng,
        resultNote: draft.notes.trim() || undefined,
        imageUrls,
      });
      if (!res.success) {
        setError(res.error.message || "Chưa lưu được kết quả. Bản nháp đã được giữ.");
        return;
      }
      try {
        sessionStorage.removeItem(key);
      } catch {
        /* Result already saved. */
      }
      onSubmitted(res.data);
    } catch {
      setError("Chưa lưu được kết quả. Bản nháp và ảnh vẫn được giữ để bạn thử lại.");
    } finally {
      activeSubmission.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form className={styles.verifyColumns} onSubmit={(e) => void submit(e)}>
      <div className={styles.taskList}>
        <fieldset className={portal.localPanel}>
          <legend className="sr-only">Hiện trạng thực tế</legend>
          <h2 className="!border-0 !p-0 !mb-2.5 text-base font-bold text-[var(--text)]">
            Hiện trạng thực tế
          </h2>
          <div className={styles.verifyChoices}>
            {results.map((result) => (
              <label key={result}>
                <input
                  type="radio"
                  name="verification-result"
                  value={result}
                  checked={draft.result === result}
                  onChange={() => {
                    setError("");
                    setDraft((previous) => ({ ...previous, result }));
                  }}
                />
                <span>{VERIFICATION_LABELS[result]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <section className={`${portal.localPanel} ${styles.verifyEvidence}`} aria-labelledby="verify-evidence">
          <h2 id="verify-evidence">Ảnh hiện trường</h2>
          <p>Chụp từ vị trí an toàn và ghi lại hiện trạng bạn quan sát được.</p>
          <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={choosePhoto} />
          <input ref={picker} type="file" accept="image/*" hidden onChange={choosePhoto} />
          {draft.photo && (
            <img className={styles.verifyPhoto} src={draft.photo} alt="Xem trước ảnh xác minh chưa gửi" />
          )}
          <div className={styles.verifyPhotoActions}>
            <button
              type="button"
              className={portal.secondary}
              disabled={preparing}
              onClick={() => camera.current?.click()}
            >
              <Camera size={17} aria-hidden="true" /> {draft.photo ? "Chụp lại" : "Chụp ảnh"}
            </button>
            <button
              type="button"
              className={portal.secondary}
              disabled={preparing}
              onClick={() => picker.current?.click()}
            >
              <ImagePlus size={17} aria-hidden="true" /> {draft.photo ? "Đổi ảnh" : "Chọn ảnh"}
            </button>
            {draft.photo && (
              <button
                type="button"
                className={portal.more}
                disabled={preparing}
                onClick={() => {
                  setDraft((previous) => ({ ...previous, photo: "" }));
                  setPhotoError("");
                }}
              >
                <Trash2 size={16} aria-hidden="true" /> Xóa ảnh
              </button>
            )}
          </div>
          {preparing && <p role="status">Đang chuẩn bị ảnh…</p>}
          {photoError && (
            <p className={styles.taskError} role="alert">
              {photoError}
            </p>
          )}
          {!draft.photo && (
            <label className={styles.verifyPhotoException}>
              <input
                type="checkbox"
                checked={draft.withoutPhoto}
                onChange={(event) => setDraft({ ...draft, withoutPhoto: event.target.checked })}
              />
              Không thể chụp ảnh an toàn
            </label>
          )}
          <label className={styles.verifyNotes} htmlFor="verification-note">
            {needsReason ? "Lý do và ghi chú hiện trường (bắt buộc)" : "Ghi chú hiện trường (nếu có)"}
          </label>
          <textarea
            id="verification-note"
            rows={4}
            maxLength={1000}
            value={draft.notes}
            aria-required={needsReason}
            onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
          />
        </section>
      </div>

      <aside className={styles.verifyAside}>
        <section className={`${portal.localPanel} ${styles.taskDetail}`} aria-label="Thông tin nhiệm vụ và gửi kết quả">
          <h2>Thông tin nhiệm vụ</h2>
          <div className={styles.taskInstruction}>
            <h3>Yêu cầu xác minh</h3>
            <p>{task.instruction?.trim() || "Cán bộ chưa ghi yêu cầu cụ thể cho nhiệm vụ này."}</p>
          </div>
          <div className={styles.taskFacts}>
            <p>
              <Clock size={16} aria-hidden="true" />
              <span>
                <strong>Hạn xác minh</strong>
                {formatTaskDeadline(task.dueAt ?? task.issue.dueAt)}
              </span>
            </p>
            <p>
              <MapPin size={16} aria-hidden="true" />
              <span>{incident.address || incident.neighborhood}</span>
            </p>
          </div>
          <p>Cán bộ sẽ kiểm tra kết quả sau khi bạn gửi.</p>
          {error && (
            <p className={styles.taskError} role="alert">
              {error}
            </p>
          )}
          <button type="submit" className={portal.primary} disabled={preparing || submitting}>
            <Send size={16} aria-hidden="true" /> {submitting ? "Đang gửi…" : "Gửi kết quả xác minh"}
          </button>
        </section>
      </aside>
    </form>
  );
}

export default function VolunteerTaskVerifyPage() {
  const { id } = useParams<{ id: string }>();
  const { role } = useAuth();
  const [task, setTask] = useState<VerificationTaskDto | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isClaiming, setIsClaiming] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const loadTask = useCallback(async () => {
    const res = await verificationsService.getVolunteerTask(id);
    if (res.success) {
      setTask(res.data);
      setLoadError(null);
    } else {
      setTask(null);
      setLoadError(res.error.message);
    }
    setIsLoaded(true);
  }, [id]);

  useEffect(() => {
    void loadTask();
  }, [loadTask]);

  const incident = task ? mapVerificationTaskToIncident(task) : null;
  const href = `/volunteer/tasks/${encodeURIComponent(task?.publicId ?? id)}`;
  const canActAsVolunteer = role === "volunteer" || role === "admin";
  const needsClaimFirst = Boolean(task && task.status === "OPEN" && !task.claimedByMe);

  async function handleClaimFirst() {
    if (!task || isClaiming) return;
    setLoadError(null);
    setIsClaiming(true);
    try {
      const res = await verificationsService.claimTask(task.publicId);
      if (res.success) {
        setTask(res.data);
      } else {
        setLoadError(res.error.message);
        await loadTask();
      }
    } finally {
      setIsClaiming(false);
    }
  }

  return (
    <main className={styles.dashboard}>
      <header className={styles.intro}>
        <div>
          <Link href={href} className={portal.more}>
            <ArrowLeft size={16} aria-hidden="true" /> Quay lại nhiệm vụ
          </Link>
          <h1>Gửi kết quả xác minh</h1>
          {incident && (
            <p>
              {incident.code} · {incident.title}
            </p>
          )}
        </div>
      </header>
      <div className={styles.taskWorkspace}>
        {submitted || task?.status === "COMPLETED" ? (
          <section className={`${portal.localPanel} ${styles.taskDetail}`} role="status">
            <h2>
              <CheckCircle2 size={19} aria-hidden="true" /> Đã gửi kết quả xác minh
            </h2>
            <p>Nhiệm vụ đã được ghi nhận và chuyển cho cán bộ xem xét kết quả.</p>
            <div className="flex flex-wrap gap-2">
              <Link href={href} className={portal.more}>
                Xem nhiệm vụ
              </Link>
              <Link href="/volunteer/history" className={portal.secondary}>
                Xem lịch sử xác minh
              </Link>
            </div>
          </section>
        ) : task && incident && needsClaimFirst && canActAsVolunteer ? (
          <section className={`${portal.localPanel} ${styles.taskDetail}`} role="status">
            <h2 className="flex items-center gap-2">
              <AlertCircle size={19} aria-hidden="true" /> Bạn chưa nhận nhiệm vụ này
            </h2>
            <p>Hãy bấm nhận nhiệm vụ để khóa hồ sơ cho mình trước khi nộp biên bản xác minh.</p>
            {loadError && (
              <p role="alert" className={styles.taskError}>
                {loadError}
              </p>
            )}
            <button
              type="button"
              disabled={isClaiming}
              onClick={() => void handleClaimFirst()}
              className={portal.primary}
            >
              {isClaiming ? "Đang nhận…" : "Nhận nhiệm vụ trước khi nộp"}
            </button>
          </section>
        ) : task && incident && task.status === "IN_PROGRESS" && task.claimedByMe && canActAsVolunteer ? (
          <VerificationForm
            key={task.publicId}
            task={task}
            incident={incident}
            onSubmitted={(updated) => {
              setTask(updated);
              setSubmitted(true);
            }}
          />
        ) : (
          <p className={portal.localPanel} role="status">
            {!isLoaded
              ? "Đang tải nhiệm vụ…"
              : loadError || "Nhiệm vụ này hiện không khả dụng để nộp kết quả xác minh."}
          </p>
        )}
      </div>
    </main>
  );
}
