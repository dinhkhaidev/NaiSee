"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Clock3, ImageOff, MapPin } from "lucide-react";
import { calculateDistanceMeters } from "@/lib/incident-store";
import { getAdditionalSupportCount, getPublicReportStatus } from "@/lib/report-progress";
import type { Incident } from "@/types/incident";
import styles from "@/app/home.module.css";

const numberFormat = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const relativeTime = new Intl.RelativeTimeFormat("vi-VN", { numeric: "always" });
const reportDate = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh",
});
const reportDateTime = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh",
});

const samplePhotos: Record<string, string> = {
  "cp-001": "/report-previews/waste-bin.jpg",
  "cp-006": "/report-previews/waste-roadside.jpg",
  "cp-040": "/report-previews/flooding.jpg",
  "cp-055": "/report-previews/pothole.jpg",
};

function ReportThumbnail({ incident, after, directory }: { incident: Incident; after: boolean; directory: boolean }) {
  const result = after ? incident.resolvedImageUrl : undefined;
  const sample = result ? undefined : samplePhotos[incident.id];
  const src = result ?? sample ?? incident.imageUrl;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  return (
    <div className={styles.reportPhoto}>
      {src && src !== failedSrc ? (
        <>
          <Image src={src} alt="" fill sizes={directory ? "(max-width: 600px) 88px, 162px" : "(max-width: 600px) 104px, (max-width: 1050px) 45vw, 280px"}
            unoptimized={!sample} onError={() => setFailedSrc(src)} />
          {sample && <span className={styles.photoLabel}>Ảnh minh họa</span>}
          {result && <span className={styles.photoLabel}>Ảnh sau xử lý</span>}
        </>
      ) : (
        <span className={styles.noPhoto}><ImageOff size={21} aria-hidden="true" /> Chưa có ảnh</span>
      )}
    </div>
  );
}

function reportTime(isoDate: string, now: number) {
  const date = Date.parse(isoDate);
  if (!Number.isFinite(date)) return null;
  const minutes = Math.floor((now - date) / 60_000);
  let label = reportDate.format(date);
  if (minutes === 0) label = "Vừa xong";
  else if (minutes > 0 && minutes < 60) label = relativeTime.format(-minutes, "minute");
  else if (minutes >= 60 && minutes < 1440) label = relativeTime.format(-Math.floor(minutes / 60), "hour");
  else if (minutes >= 1440 && minutes < 43_200) label = relativeTime.format(-Math.floor(minutes / 1440), "day");
  return { label, full: reportDateTime.format(date) };
}

export function PublicReportCard({ incident, now, distanceOrigin, showResult = false }: {
  incident: Incident;
  now: number;
  distanceOrigin?: { lat: number; lng: number };
  showResult?: boolean;
}) {
  const after = showResult && incident.status === "resolved";
  const supportCount = getAdditionalSupportCount(incident.confirmationsCount);
  const Heading = showResult ? "h2" : "h3";
  const timestamp = after ? incident.resolvedAt ?? incident.updatedAt : showResult ? incident.updatedAt : incident.createdAt;
  const time = reportTime(timestamp, now);
  const distance = distanceOrigin && Number.isFinite(incident.lat) && Number.isFinite(incident.lng)
    ? calculateDistanceMeters(distanceOrigin.lat, distanceOrigin.lng, incident.lat, incident.lng) : null;

  return (
    <li>
      <Link href={`/reports/${incident.id}`}>
        <ReportThumbnail incident={incident} after={after} directory={showResult} />
        <div className={styles.reportCopy}>
          <span className={styles.reportCategory}>{incident.categoryLabel}</span>
          <Heading>{incident.title}</Heading>
          <span className={styles.address}><MapPin size={14} aria-hidden="true" /> {incident.address}</span>
          {after && incident.officialResponse && <p className={styles.reportExcerpt}>{incident.officialResponse}</p>}
          <div className={styles.reportBottom}>
            <span className={styles.reportStatus} data-status={incident.status}>{getPublicReportStatus(incident)}</span>
            <div className={styles.reportDetails}>
              {time && <time dateTime={timestamp} title={time.full} className={styles.reportTime}>
                <Clock3 size={14} aria-hidden="true" /> {showResult && !after && "Cập nhật "}{time.label}
              </time>}
              {distance !== null && <span className={styles.reportDistance}>
                {distance < 100 ? "Cách dưới 0,1 km" : `Cách ${numberFormat.format(distance / 1000)} km`}
              </span>}
              {showResult && !after && supportCount > 0 && <span>{supportCount} người cũng gặp</span>}
            </div>
            {showResult && <span className={styles.reportAction}>{after ? "Xem tiến trình và kết quả" : "Xem tiến trình xử lý"}</span>}
          </div>
        </div>
      </Link>
    </li>
  );
}

