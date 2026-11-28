"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Camera, Clock, ExternalLink, MapPin, Navigation } from "lucide-react";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import { CATEGORY_LABELS, calculateDistanceMeters } from "@/lib/incident-store";
import { DONG_NAI_CENTER } from "@/lib/incidents-data";
import { useAuth } from "@/lib/auth-context";
import { isPublicIncident } from "@/lib/public-incidents";
import { TASK_LABELS, VERIFICATION_LABELS, type VolunteerTaskState } from "@/lib/volunteer-task";
import {
  verificationsService,
  type VerificationTaskDto,
} from "@/services/verifications.service";
import type { Incident } from "@/types/incident";
import portal from "@/app/home.module.css";
import styles from "./volunteer.module.css";

const DATE_FORMAT = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});
const NUMBER_FORMAT = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });

export function formatTaskDeadline(deadlineAt?: string | null) {
  const time = Date.parse(deadlineAt ?? "");
  return Number.isFinite(time) ? DATE_FORMAT.format(time) : "Chưa đặt hạn xác minh";
}

export function formatTaskDistance(meters: number) {
  return meters < 1000 ? `${meters} m` : `${NUMBER_FORMAT.format(meters / 1000)} km`;
}

export function useTaskLocation() {
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState("");
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    let expired = false;
    void navigator.permissions
      ?.query({ name: "geolocation" })
      .then((permission) => {
        if (!expired && permission.state === "granted") {
          navigator.geolocation?.getCurrentPosition(
            ({ coords }) => {
              if (!expired) setLocation({ lat: coords.latitude, lng: coords.longitude });
            },
            undefined,
            { timeout: 8000, maximumAge: 60_000 },
          );
        }
      })
      .catch(() => {});
    return () => {
      expired = true;
    };
  }, []);

  function requestLocation() {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("Thiết bị này chưa hỗ trợ lấy vị trí.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocation({ lat: coords.latitude, lng: coords.longitude });
        setLocating(false);
      },
      (error) => {
        setLocationError(
          error.code === error.PERMISSION_DENIED
            ? "Hãy cho phép truy cập vị trí trong trình duyệt để dùng GPS."
            : "Chưa lấy được vị trí. Bạn có thể thử lại.",
        );
        setLocating(false);
      },
      { timeout: 8000, maximumAge: 60_000 },
    );
  }

  return {
    origin: location ?? DONG_NAI_CENTER,
    hasGps: location !== null,
    locating,
    locationError,
    requestLocation,
  };
}

type TaskLocation = Pick<ReturnType<typeof useTaskLocation>, "origin" | "hasGps">;

export default function VolunteerTaskDetails({
  incident,
  state,
  location,
  verificationPublicId,
  instruction,
  deadlineAt,
  onTaskChanged,
}: {
  incident: Incident;
  state: VolunteerTaskState;
  location: TaskLocation;
  verificationPublicId?: string;
  instruction?: string | null;
  deadlineAt?: string | null;
  onTaskChanged?: (updated?: VerificationTaskDto) => void;
}) {
  const { user, role } = useAuth();
  const [error, setError] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  const taskId = verificationPublicId || incident.verification?.id || incident.id;
  const verification = incident.verification;
  const distance = calculateDistanceMeters(
    location.origin.lat,
    location.origin.lng,
    incident.lat,
    incident.lng,
  );
  const taskHref = `/volunteer/tasks/${encodeURIComponent(taskId)}`;
  const canActAsVolunteer = role === "volunteer" || role === "admin" || user.role === "volunteer";
  const coordinatesValid = Number.isFinite(incident.lat) && Number.isFinite(incident.lng);
  const showsResult = state === "completed" || state === "submitted" || state === "needsRevision";
  const effectiveDeadline = deadlineAt ?? incident.deadlineAt;
  const effectiveInstruction = instruction ?? incident.intakeNote;

  async function handleClaim() {
    if (claiming) return;
    setError("");
    setClaiming(true);
    try {
      const res = await verificationsService.claimTask(taskId);
      if (res.success) {
        onTaskChanged?.(res.data);
      } else {
        setError(res.error.message || "Nhiệm vụ đã thay đổi. Hãy kiểm tra lại trạng thái.");
        onTaskChanged?.();
      }
    } catch {
      setError("Chưa lưu được thay đổi. Hãy thử lại.");
    } finally {
      setClaiming(false);
    }
  }

  return (
    <section className={`${portal.localPanel} ${styles.taskDetail}`} aria-labelledby="volunteer-task-title">
      <div className={styles.taskTags}>
        <span className={portal.lookupCodeBadge}>{incident.code}</span>
        <span className={portal.reportCategory}>
          {incident.categoryLabel || CATEGORY_LABELS[incident.category]}
        </span>
        <span className={styles.taskStatus} data-task-state={state}>
          {TASK_LABELS[state]}
        </span>
      </div>
      <h2 id="volunteer-task-title">{incident.title}</h2>
      <section className={styles.taskInstruction} aria-label="Yêu cầu xác minh">
        <h3>Yêu cầu xác minh</h3>
        <p>{effectiveInstruction?.trim() || "Cán bộ chưa ghi yêu cầu cụ thể cho nhiệm vụ này."}</p>
      </section>
      <div className={styles.taskFacts}>
        <p>
          <Clock size={17} aria-hidden="true" />
          <span>
            <strong>Hạn xác minh</strong>
            {formatTaskDeadline(effectiveDeadline)}
          </span>
        </p>
        <p>
          <MapPin size={17} aria-hidden="true" />
          <span>
            <strong>{incident.address || incident.neighborhood}</strong>
            {coordinatesValid &&
              `Cách ${formatTaskDistance(distance)} từ ${location.hasGps ? "vị trí GPS của bạn" : "trung tâm tỉnh Đồng Nai"}`}
          </span>
        </p>
        {coordinatesValid && (
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${incident.lat},${incident.lng}`}
            target="_blank"
            rel="noreferrer"
            className={portal.more}
          >
            <Navigation size={16} aria-hidden="true" /> Chỉ đường Google Maps{" "}
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        )}
      </div>

      <section className={styles.taskOriginal} aria-label="Phản ánh ban đầu">
        <h3>Phản ánh ban đầu của người dân</h3>
        {incident.imageUrl && (
          <button
            type="button"
            className={styles.taskPhoto}
            onClick={() => setZoomImage(incident.imageUrl ?? null)}
            aria-label="Phóng to ảnh phản ánh"
          >
            <img src={incident.imageUrl} alt="Ảnh hiện trường người dân gửi" />
          </button>
        )}
        <p>{incident.description || "Chưa có mô tả bổ sung."}</p>
      </section>

      <div className={styles.taskActions}>
        {error && (
          <p role="alert" className={styles.taskError}>
            {error}
          </p>
        )}
        {state === "available" && canActAsVolunteer && (
          <button
            type="button"
            className={portal.primary}
            disabled={claiming}
            onClick={() => void handleClaim()}
          >
            {claiming ? "Đang nhận nhiệm vụ…" : "Nhận nhiệm vụ"}
          </button>
        )}
        {state === "assigned" && (
          <p className={portal.distanceOrigin}>
            Nếu không thể tham gia, hãy liên hệ cán bộ đã giao nhiệm vụ.
          </p>
        )}
        {state === "unsafe" && (
          <p role="alert" className={styles.taskError}>
            Sự cố ở mức nguy hiểm. Hãy giữ khoảng cách và liên hệ cán bộ để điều phối.
          </p>
        )}
        {state === "submitted" && (
          <p role="status" className={styles.taskInstruction}>
            Đã gửi kết quả. Cán bộ sẽ kiểm tra bằng chứng và quyết định bước xử lý tiếp theo.
          </p>
        )}
        {state === "needsRevision" && (
          <p className={styles.taskInstruction}>
            Cán bộ yêu cầu bổ sung kết quả. Nếu chưa rõ nội dung cần bổ sung, hãy liên hệ cán bộ phụ trách.
          </p>
        )}
        {canActAsVolunteer && (state === "inProgress" || state === "needsRevision" || state === "accepted") && (
          <Link href={`${taskHref}/verify`} className={portal.primary}>
            <Camera size={16} aria-hidden="true" />
            {state === "needsRevision" ? "Bổ sung kết quả xác minh" : "Gửi kết quả xác minh"}
          </Link>
        )}
        {showsResult && verification && (
          <details className={styles.taskResult}>
            <summary>Xem kết quả xác minh đã gửi</summary>
            <p>
              <strong>{VERIFICATION_LABELS[verification.result]}</strong>
            </p>
            {verification.notes && <p>{verification.notes}</p>}
            {verification.evidenceImageUrl && (
              <button
                type="button"
                className={styles.taskPhoto}
                onClick={() => setZoomImage(verification.evidenceImageUrl)}
                aria-label="Phóng to ảnh xác minh"
              >
                <img src={verification.evidenceImageUrl} alt="Ảnh xác minh đã gửi" />
              </button>
            )}
          </details>
        )}
        {isPublicIncident(incident) && (
          <Link href={`/reports/${encodeURIComponent(incident.code || incident.id)}`} className={portal.more}>
            Xem đầy đủ hồ sơ phản ánh <ExternalLink size={14} aria-hidden="true" />
          </Link>
        )}
      </div>

      <ImageLightbox
        src={zoomImage}
        alt="Ảnh hiện trường phóng to"
        caption="Ảnh hiện trường"
        onClose={() => setZoomImage(null)}
      />
    </section>
  );
}
