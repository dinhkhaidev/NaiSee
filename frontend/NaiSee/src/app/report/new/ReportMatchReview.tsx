"use client";

import { useState, type ReactNode, type Ref } from "react";
import { ArrowLeft, MapPin } from "lucide-react";
import type { Incident } from "@/types/incident";
import portal from "@/app/home.module.css";
import styles from "./report.module.css";

type Match = { incident: Incident; distanceMeters: number };

type Props = {
  matches: Match[];
  photo: string;
  headingRef: Ref<HTMLHeadingElement>;
  disabled: boolean;
  onMatch: (incident: Incident) => void;
  onNewReport: () => void;
  onEditLocation: () => void;
  children?: ReactNode;
};

export function ReportMatchReview({
  matches, photo, headingRef, disabled, onMatch, onNewReport, onEditLocation, children,
}: Props) {
  const [candidateId, setCandidateId] = useState("");
  const candidate = matches.find(({ incident }) => incident.id === candidateId) ?? matches[0];
  if (!candidate) return null;

  const { incident, distanceMeters } = candidate;
  const address = incident.address.replace(/(?:\s+\d{5,6})?,\s*(?:Việt Nam|Vietnam)$/iu, "");
  const distance = Math.round(distanceMeters);

  return (
    <section className={styles.panel} aria-labelledby="report-match-title">
      <div className={styles.matchHeading}>
        <h2 id="report-match-title" ref={headingRef} tabIndex={-1} className={styles.heading}>
          Đây có phải cùng một sự cố?
        </h2>
        <p>So sánh ảnh và địa điểm trước khi chọn hồ sơ.</p>
      </div>
      {children}
      {matches.length > 1 && (
        <div className={styles.field}>
          <label htmlFor="report-match-candidate">Phản ánh tương tự ({matches.length})</label>
          <select id="report-match-candidate" value={incident.id} onChange={(event) => setCandidateId(event.target.value)}>
            {matches.map(({ incident: item }) => (
              <option key={item.id} value={item.id}>{item.code} · {item.title}</option>
            ))}
          </select>
        </div>
      )}
      <div className={styles.matchDetails}>
        <div className={styles.matchMeta}>
          <span>{incident.code}</span>
          <span className={styles.matchStatus}>{incident.statusLabel}</span>
        </div>
        <h3>{incident.title}</h3>
        <p className={styles.matchLocation}>
          <MapPin size={18} aria-hidden="true" />
          <span>
            <strong>{distance === 0 ? "Ngay tại điểm bạn chọn" : `Cách điểm bạn chọn ${distance} m`}</strong>
            {address}
          </span>
        </p>
      </div>
      <div className={styles.matchPhotos}>
        <div>
          <p>Ảnh bạn vừa chọn</p>
          <img src={photo} alt="Ảnh hiện trường bạn vừa chọn" />
        </div>
        <div>
          <p>Ảnh trong hồ sơ</p>
          {incident.imageUrl
            ? <img src={incident.imageUrl} alt="Ảnh hiện trường trong hồ sơ phản ánh" />
            : <p className={styles.missingPhoto}>Chưa có ảnh</p>}
        </div>
      </div>
      <div className={styles.matchActions}>
        <button type="button" className={portal.primary} disabled={disabled} onClick={() => onMatch(incident)}>
          Cùng sự cố · Bổ sung ảnh
        </button>
        <button type="button" className={portal.secondary} onClick={onNewReport}>
          Sự cố khác · Tạo phản ánh mới
        </button>
      </div>
      <button type="button" className={styles.draftLink} onClick={onEditLocation}>
        <ArrowLeft size={18} aria-hidden="true" /> Đổi vị trí
      </button>
    </section>
  );
}
