"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, Copy } from "lucide-react";
import { mapPublicIssueToIncident } from "@/lib/api/issue.adapter";
import { useAuth } from "@/lib/auth-context";
import { getAdditionalSupportCount } from "@/lib/report-progress";
import { issuesService } from "@/services/issues.service";
import type { Incident } from "@/types/incident";
import portal from "@/app/home.module.css";
import styles from "../../new/report.module.css";

export default function ReportSuccessPage() {
  const { code } = useParams<{ code: string }>();
  const { isLargeTextMode } = useAuth();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [intent, setIntent] = useState<string | null>(null);

  useEffect(() => {
    setIntent(new URLSearchParams(window.location.search).get("kind"));
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      const res = await issuesService.getDetail(code);
      if (!active) return;
      if (res.success) {
        setIncident(mapPublicIssueToIncident(res.data));
      }
      setLoaded(true);
    }
    void load();
    return () => {
      active = false;
    };
  }, [code]);

  const supportCount = getAdditionalSupportCount(incident?.confirmationsCount ?? 0);
  const contributed = intent === "support" || intent === "supplement";
  const supplemented = intent === "supplement";

  const handleCopy = () => {
    navigator.clipboard.writeText(incident?.code || code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`${portal.home} ${styles.screen}`} data-large={isLargeTextMode}>
      <header className={styles.wizardHeader}>
        <div className={styles.headerInner}>
          <h1>{contributed ? "Kết quả ghi nhận" : "Gửi phản ánh"}</h1>
          {!contributed && (
            <ol className={styles.steps} aria-label="Các bước gửi phản ánh">
              {["Ảnh hiện trường", "Vị trí", "Kiểm tra và gửi"].map((label, index) => (
                <li
                  key={label}
                  className={styles.stepButton}
                  data-complete={index < 2}
                  aria-current={index === 2 ? "step" : undefined}
                >
                  <span className={styles.stepNumber} aria-hidden="true">
                    {index < 2 ? "✓" : 3}
                  </span>
                  <span className={styles.stepLabel}>{label}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </header>
      <main className={styles.container}>
        <section className={`${styles.panel} ${styles.successPanel}`}>
          {incident ? (
            <>
              <div className={styles.successIcon}>
                <CheckCircle2 size={34} aria-hidden="true" />
              </div>
              <div>
                <h2 className={styles.heading}>
                  {contributed
                    ? supplemented
                      ? "Đã lưu ảnh bổ sung"
                      : "Đã cùng ghi nhận sự cố"
                    : "Đã gửi phản ánh thành công"}
                </h2>
                <p className={styles.intro}>
                  {contributed
                    ? "Thông tin và ảnh đã được cập nhật vào hồ sơ để cán bộ xem xét."
                    : "Phản ánh đã được lưu lên hệ thống và đang chờ cán bộ tiếp nhận."}
                </p>
              </div>
              <dl className={styles.receipt}>
                <div>
                  <dt>Mã hồ sơ</dt>
                  <dd className="flex items-center gap-2">
                    <span>{incident.code}</span>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-0.5 text-xs font-semibold"
                    >
                      <Copy size={12} aria-hidden="true" />
                      {copied ? "Đã sao chép" : "Sao chép"}
                    </button>
                  </dd>
                </div>
                <div>
                  <dt>Trạng thái</dt>
                  <dd>{incident.stageLabel || incident.statusLabel}</dd>
                </div>
                {contributed && supportCount > 0 && (
                  <div>
                    <dt>Số người cũng gặp sự cố</dt>
                    <dd>{supportCount} người</dd>
                  </div>
                )}
              </dl>
              <Link className={portal.primary} href={`/my-reports/${incident.code}`}>
                Xem hồ sơ
              </Link>
              <Link className={portal.secondary} href="/my-reports">
                Phản ánh của tôi
              </Link>
            </>
          ) : (
            <>
              <h2 className={styles.heading}>
                {loaded ? "Không tìm thấy phản ánh của bạn" : "Đang tải phản ánh…"}
              </h2>
              <Link className={portal.secondary} href="/my-reports">
                Phản ánh của tôi
              </Link>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
