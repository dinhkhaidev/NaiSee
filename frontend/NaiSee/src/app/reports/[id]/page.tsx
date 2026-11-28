"use client";

import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, MapPin, Users } from "lucide-react";
import { mapPublicIssueToIncident } from "@/lib/api/issue.adapter";
import { useAuth } from "@/lib/auth-context";
import { formatOfficialResponseForDisplay } from "@/lib/official-response";
import { isPublicIncident } from "@/lib/public-incidents";
import {
  formatReportDate as formatDate,
  getAdditionalSupportCount,
  getPublicReportStatus,
  getPublicReportTimeline,
} from "@/lib/report-progress";
import { issuesService } from "@/services/issues.service";
import type { Incident } from "@/types/incident";
import { LiquidBeforeAfterImage } from "@/components/ui/LiquidBeforeAfterImage";
import styles from "../../home.module.css";

const LocationMap = dynamic(
  () => import("@/components/map/ReportLocationMap").then((module) => module.ReportLocationMap),
  { ssr: false, loading: () => <p>Đang tải bản đồ…</p> },
);

export default function PublicReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { role, isAuthenticated, isAuthReady, isLargeTextMode } = useAuth();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [supportMessage, setSupportMessage] = useState<string | null>(null);
  const [alreadySupported, setAlreadySupported] = useState(false);
  const [isSupporting, setIsSupporting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadDetail() {
      setLoaded(false);
      setLoadError(null);
      const res = await issuesService.getDetail(id);
      if (!active) return;

      if (res.success) {
        const mapped = mapPublicIssueToIncident(res.data);
        setIncident(isPublicIncident(mapped) ? mapped : null);
      } else {
        setIncident(null);
        setLoadError(res.error.message);
      }
      setLoaded(true);
    }
    void loadDetail();
    return () => {
      active = false;
    };
  }, [id]);

  const resolved = incident?.status === "resolved";
  const supportCount = getAdditionalSupportCount(incident?.confirmationsCount ?? 0);
  const afterPhoto = resolved ? incident.resolvedImageUrl : undefined;
  const timeline = incident ? getPublicReportTimeline(incident) : [];
  async function handleMeToo() {
    if (!incident || isSupporting) return;
    if (!isAuthenticated || (role !== "citizen" && role !== "volunteer")) {
      setSupportMessage(
        "Vui lòng đăng nhập bằng tài khoản Người dân (qua Trang Đăng nhập) để ghi nhận 'Tôi cũng gặp'.",
      );
      return;
    }

    setIsSupporting(true);
    setSupportMessage(null);
    try {
      const res = await issuesService.meToo(incident.code || incident.id);
      if (res.success) {
        setIncident(mapPublicIssueToIncident(res.data));
        setAlreadySupported(true);
        setSupportMessage("Đã ghi nhận thêm lượt xác nhận của bạn.");
      } else if (res.error.code === "CONFLICT") {
        setAlreadySupported(true);
        setSupportMessage(res.error.message);
      } else {
        setSupportMessage(res.error.message);
      }
    } finally {
      setIsSupporting(false);
    }
  }

  return (
    <div className={styles.home} data-large={isLargeTextMode}>
      <main className={`${styles.container} ${styles.explore} ${styles.myDetailPage}`}>
        <Link href="/reports" className={styles.more}>
          <ArrowLeft size={17} aria-hidden="true" /> Phản ánh hiện trường
        </Link>
        {!incident ? (
          <section className={styles.localPanel}>
            <h1>
              {!loaded
                ? "Đang tải phản ánh…"
                : loadError || "Hồ sơ chưa được công khai hoặc không tồn tại"}
            </h1>
            {loaded && (
              <Link href="/my-reports" className={styles.more}>
                Mở Phản ánh của tôi
              </Link>
            )}
          </section>
        ) : (
          <>
            <header className={`${styles.localPanel} ${styles.myDetailIntro}`}>
              <div className={styles.detailMeta}>
                <strong>{incident.categoryLabel}</strong>
                <span className={styles.reportStatus} data-status={incident.status}>
                  {getPublicReportStatus(incident)}
                </span>
                <span>{incident.code}</span>
              </div>
              {(incident.assignedUnit || (!resolved && incident.deadlineAt)) && (
                <dl className={styles.detailFacts}>
                  {incident.assignedUnit && (
                    <div>
                      <dt>Đơn vị phụ trách</dt>
                      <dd>{incident.assignedUnit}</dd>
                    </div>
                  )}
                  {!resolved && incident.assignedUnit && incident.deadlineAt && (
                    <div>
                      <dt>Hạn xử lý</dt>
                      <dd>{formatDate(incident.deadlineAt)}</dd>
                    </div>
                  )}
                </dl>
              )}
              <h1>{incident.title}</h1>
              <div className={styles.detailMeta}>
                <time dateTime={incident.createdAt}>Gửi lúc {formatDate(incident.createdAt)}</time>
                <span className={styles.address}>
                  <MapPin size={15} aria-hidden="true" /> {incident.address}
                </span>
              </div>
            </header>

            <div className={styles.myDetailGrid}>
              <div className={styles.myDetailSections}>
                <section className={styles.localPanel}>
                  <h2>Nội dung phản ánh</h2>
                  {incident.imageUrl && (
                    <figure className={styles.myDetailFigure}>
                      <div className={styles.detailPhoto}>
                        <Image
                          src={incident.imageUrl}
                          alt={`Ảnh hiện trường: ${incident.title}`}
                          fill
                          sizes="(max-width: 760px) 100vw, 720px"
                          unoptimized
                        />
                      </div>
                      <figcaption>Ảnh hiện trường khi gửi</figcaption>
                    </figure>
                  )}
                  <p className={styles.myDetailText}>{incident.description}</p>
                  {supportCount > 0 && (
                    <span className={styles.reportSupport}>
                      <Users size={15} aria-hidden="true" />
                      <span>
                        <strong>{supportCount}</strong> người cũng gặp sự cố này
                      </span>
                    </span>
                  )}
                  {!resolved && (
                    <div className={styles.myPublicReportActions}>
                      <button
                        type="button"
                        className={styles.secondary}
                        disabled={!isAuthReady || alreadySupported || isSupporting}
                        onClick={() => void handleMeToo()}
                      >
                        {alreadySupported
                          ? "Đã ghi nhận"
                          : isSupporting
                            ? "Đang gửi..."
                            : "Tôi cũng gặp vấn đề này"}
                      </button>
                      {supportMessage && (
                        <p className="text-xs text-[#23537A] mt-1" role="status">
                          {supportMessage}
                        </p>
                      )}
                    </div>
                  )}
                </section>

                {timeline.length > 0 && (
                  <section id="tien-trinh-xu-ly" className={styles.localPanel}>
                    <h2>Tiến trình xử lý</h2>
                    <ol className={styles.myDetailTimeline} role="list">
                      {timeline.map(({ label, date, detail, pending }) => (
                        <li key={label} data-state={pending ? "pending" : undefined}>
                          <strong>{label}</strong>
                          <span className={styles.myDetailStepMeta}>
                            {date && <time dateTime={date}>{formatDate(date)}</time>}
                            {detail && <span>{detail}</span>}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </section>
                )}

                {resolved && (
                  <section className={styles.localPanel}>
                    <h2>Kết quả xử lý</h2>
                    <div className={styles.officialResponseBox}>
                      <p className={styles.myDetailText}>
                        {formatOfficialResponseForDisplay(incident)}
                      </p>
                    </div>
                    {afterPhoto && (
                      <figure className={styles.myDetailFigure}>
                        {incident.imageUrl ? (
                          <LiquidBeforeAfterImage
                            beforeImage={incident.imageUrl}
                            afterImage={afterPhoto}
                            alt={`Đối chiếu trước và sau xử lý: ${incident.title}`}
                          />
                        ) : (
                          <div className={styles.detailPhoto}>
                            <Image
                              src={afterPhoto}
                              alt="Ảnh sau xử lý"
                              fill
                              sizes="(max-width: 760px) 100vw, 720px"
                              unoptimized
                            />
                          </div>
                        )}
                        <figcaption>
                          {incident.imageUrl
                            ? "Nhấn vào ảnh để chuyển đổi giữa hiện trạng Trước và Sau xử lý"
                            : "Ảnh sau xử lý"}
                        </figcaption>
                      </figure>
                    )}
                    <Link className={styles.more} href="/report/new">
                      Sự cố tái diễn? Gửi phản ánh mới
                    </Link>
                  </section>
                )}
              </div>

              <aside className={styles.localPanel}>
                <h2>Vị trí phản ánh</h2>
                <p>{incident.address}</p>
                {Number.isFinite(incident.lat) && Number.isFinite(incident.lng) && (
                  <LocationMap lat={incident.lat} lng={incident.lng} />
                )}
                <Link className={styles.more} href="/nearby-reports">
                  Mở bản đồ quanh tôi
                </Link>
              </aside>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
