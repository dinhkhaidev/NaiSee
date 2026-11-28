"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import portal from "@/app/home.module.css";
import { mapPublicIssueToIncident } from "@/lib/api/issue.adapter";
import { staffService } from "@/services/staff.service";
import type { Incident } from "@/types/incident";
import { useOfficerIncidents } from "../../OfficerArea";
import {
  CaseActions,
  CaseEvidence,
  CaseHistory,
  CaseLifecycle,
  CaseTitle,
  useCaseDirection,
} from "../CaseWorkspace";
import { caseListReturn, casePhotoCount } from "../case-workflow";
import styles from "../../admin.module.css";

function CaseDetails() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const records = useOfficerIncidents();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const caseDirection = useCaseDirection(incident ?? undefined);
  const backHref = caseListReturn(search.get("from"));
  const [now, setNow] = useState(() => Date.now());

  const loadDetail = useCallback(async () => {
    const res = await staffService.getDetail(id);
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

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!incident) return;
    const target = document.getElementById(window.location.hash.slice(1));
    target?.scrollIntoView({ block: "start" });
  }, [incident]);

  return (
    <div className={styles.caseCenter}>
      <Link href={backHref} className={portal.more}>
        <ArrowLeft size={16} aria-hidden="true" /> Trung tâm xử lý hồ sơ
      </Link>
      {!incident ? (
        <section className={portal.localPanel} role="status">
          {!loaded ? "Đang tải hồ sơ…" : loadError || "Không tìm thấy hồ sơ trong hệ thống."}
        </section>
      ) : (
        <>
          <section className={portal.localPanel} aria-label="Tổng quan hồ sơ">
            <CaseTitle incident={incident} level={1} />
            <dl className={styles.caseSummary}>
              <div>
                <dt>Người ghi nhận</dt>
                <dd>{incident.confirmationsCount} người</dd>
              </div>
              <div>
                <dt>Ảnh từ người dân</dt>
                <dd>{casePhotoCount(incident)} ảnh</dd>
              </div>
              <div>
                <dt>Đơn vị phụ trách</dt>
                <dd>{incident.assignedUnit || "Chưa phân công"}</dd>
              </div>
            </dl>
            <CaseLifecycle incident={incident} direction={caseDirection.direction} />
          </section>
          <div className={styles.caseDetailColumns} key={incident.id}>
            <CaseEvidence
              incident={incident}
              listHref={backHref.split("#")[0]}
              related={records?.filter(
                (item) =>
                  item.id !== incident.id &&
                  (item.id === incident.duplicateOfId || item.duplicateOfId === incident.id),
              )}
              onUpdated={(updated) => {
                if (updated) setIncident(updated);
                else void loadDetail();
              }}
            />
            <CaseActions
              incident={incident}
              now={now}
              {...caseDirection}
              onUpdated={(updated) => {
                if (updated) setIncident(updated);
                else void loadDetail();
              }}
            />
          </div>
          <CaseHistory incident={incident} />
        </>
      )}
    </div>
  );
}

export default function OfficerCaseDetailsPage() {
  return (
    <Suspense fallback={<p role="status">Đang tải hồ sơ…</p>}>
      <CaseDetails />
    </Suspense>
  );
}
