"use client";

import Image from "next/image";
import { useRef, useState, type FormEvent } from "react";
import { mapPublicIssueToIncident } from "@/lib/api/issue.adapter";
import { useAuth } from "@/lib/auth-context";
import { isOpenForEvidence } from "@/lib/incident-store";
import { formatReportDate } from "@/lib/report-progress";
import { MAX_REPORT_PHOTO_BYTES, prepareReportPhoto } from "@/lib/report-photo";
import { issuesService } from "@/services/issues.service";
import { mediaService } from "@/services/media.service";
import type { Incident } from "@/types/incident";
import { ReportCamera } from "../../report/new/ReportCamera";
import styles from "../../home.module.css";

export function IssuePhotoContribution({
  incident,
  session: _session,
  onUpdated,
}: {
  incident: Incident;
  session: string;
  onUpdated?: (updated: Incident) => void;
}) {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [camera, setCamera] = useState(false);
  const [photo, setPhoto] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const selection = useRef(0);
  const pendingFile = useRef<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const history = (incident.supportEvidence ?? []).slice().reverse();
  const canContribute = isOpenForEvidence(incident);

  async function choosePhoto(file: File) {
    const request = ++selection.current;
    setCamera(false);
    setError("");
    setSuccess(false);
    if (!file.type.startsWith("image/") || file.size > MAX_REPORT_PHOTO_BYTES) {
      setLoading(false);
      setError("Hãy chọn ảnh có dung lượng tối đa 10 MB.");
      return;
    }
    setLoading(true);
    try {
      const image = await prepareReportPhoto(file);
      if (request === selection.current) {
        pendingFile.current = new File([image.jpeg], file.name || "evidence.jpg", {
          type: "image/jpeg",
        });
        setPhoto(image.dataUrl);
      }
    } catch {
      if (request === selection.current) setError("Chưa mở được ảnh. Hãy thử chọn ảnh khác.");
    } finally {
      if (request === selection.current) setLoading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!photo || loading || submitting) return;
    if (!isAuthenticated) {
      setError("Vui lòng đăng nhập OTP để gửi ảnh bổ sung.");
      return;
    }
    if (!pendingFile.current) {
      setError("Vui lòng chọn lại ảnh hiện trường.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const uploadRes = await mediaService.upload(pendingFile.current, "BEFORE");
      if (!uploadRes.success) {
        setError(`Chưa tải được ảnh lên máy chủ: ${uploadRes.error.message}`);
        return;
      }
      const res = await issuesService.addEvidence(incident.code || incident.id, {
        imageUrls: [uploadRes.data.url],
        note: note.trim() || undefined,
      });
      if (!res.success) {
        setError(res.error.message);
        return;
      }
      onUpdated?.(mapPublicIssueToIncident(res.data));
      pendingFile.current = null;
      setPhoto("");
      setNote("");
      setCamera(false);
      setOpen(false);
      setSuccess(true);
    } catch {
      setError("Chưa lưu được ảnh. Ảnh và ghi chú vẫn còn để bạn thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!canContribute && !history.length) return null;

  return (
    <section className={styles.localPanel} aria-labelledby="my-evidence-title">
      <h2 id="my-evidence-title">Ảnh bổ sung của bạn</h2>
      {success && <p className={styles.evidenceStatus} role="status">Đã lưu ảnh bổ sung để cán bộ xem xét.</p>}
      {canContribute && !open && (
        <button type="button" className={styles.secondary} onClick={() => {
          setSuccess(false);
          setOpen(true);
        }}>Bổ sung ảnh hiện trường</button>
      )}
      {canContribute && open && (
        <form className={styles.myDetailForm} onSubmit={submit}>
          <p>Cán bộ sẽ xem xét ảnh bạn gửi bổ sung.</p>
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void choosePhoto(file);
          }} />
          {camera ? (
            <ReportCamera onCapture={(file) => void choosePhoto(file)}
              onChooseFile={() => fileInput.current?.click()} onClose={() => setCamera(false)} />
          ) : (
            <>
              {photo && (
                <figure className={styles.myDetailFigure}>
                  <div className={styles.detailPhoto}>
                    <Image src={photo} alt="Xem trước ảnh bổ sung" fill sizes="(max-width: 760px) 100vw, 760px" unoptimized />
                  </div>
                  <figcaption>Ảnh chưa gửi</figcaption>
                </figure>
              )}
              <div className={styles.evidenceActions}>
                <button type="button" className={styles.secondary} disabled={loading} onClick={() => setCamera(true)}>
                  {photo ? "Chụp lại" : "Chụp ảnh"}
                </button>
                <button type="button" className={styles.secondary} disabled={loading} onClick={() => fileInput.current?.click()}>
                  {photo ? "Đổi ảnh" : "Chọn ảnh có sẵn"}
                </button>
                {photo && <button type="button" className={styles.secondary} disabled={loading} onClick={() => {
                  setPhoto("");
                  setError("");
                }}>Xóa ảnh chưa gửi</button>}
              </div>
            </>
          )}
          {loading && <p role="status">Đang chuẩn bị ảnh…</p>}
          <label>Ghi chú (nếu cần)
            <textarea value={note} maxLength={500} rows={3} onChange={(event) => setNote(event.target.value)} />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className={styles.evidenceActions}>
            <button type="submit" className={styles.primary} disabled={!photo || loading || submitting || camera}>
              {submitting ? "Đang gửi..." : "Gửi ảnh bổ sung"}
            </button>
            <button type="button" className={styles.secondary} disabled={submitting} onClick={() => {
              selection.current++;
              pendingFile.current = null;
              setLoading(false);
              setCamera(false);
              setOpen(false);
              setPhoto("");
              setNote("");
              setError("");
            }}>Hủy</button>
          </div>
        </form>
      )}
      {history.length > 0 && (
        <ul className={styles.evidenceHistory} role="list">
          {history.map((entry, index) => (
            <li key={`${entry.submittedAt}-${index}`}>
              <Image src={entry.photo} alt="Ảnh bạn đã gửi bổ sung" width={96} height={72} unoptimized />
              <div>
                <time dateTime={entry.submittedAt}>{formatReportDate(entry.submittedAt)}</time>
                {entry.note && <p>{entry.note}</p>}
                {entry.location?.address && <p>{entry.location.address}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
