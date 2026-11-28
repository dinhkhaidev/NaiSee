"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowLeft } from "lucide-react";
import { mapVerificationTaskToIncident } from "@/lib/api/issue.adapter";
import { getTaskStateFromVerificationDto } from "@/lib/volunteer-task";
import {
  verificationsService,
  type VerificationTaskDto,
} from "@/services/verifications.service";
import portal from "@/app/home.module.css";
import styles from "@/app/volunteer/volunteer.module.css";
import VolunteerTaskDetails, { useTaskLocation } from "@/app/volunteer/VolunteerTaskDetails";

const TaskLocationMap = dynamic(
  () => import("@/components/map/IncidentMap").then(({ IncidentMap }) => IncidentMap),
  { ssr: false, loading: () => <p role="status">Đang tải bản đồ vị trí…</p> },
);

export default function VolunteerTaskPage() {
  const { id } = useParams<{ id: string }>();
  const location = useTaskLocation();
  const [task, setTask] = useState<VerificationTaskDto | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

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
  const state = task ? getTaskStateFromVerificationDto(task) : null;

  return (
    <main className={styles.dashboard}>
      <header className={styles.intro}>
        <div>
          <Link href="/volunteer" className={portal.more}>
            <ArrowLeft size={16} aria-hidden="true" /> Danh sách nhiệm vụ
          </Link>
          <h1>Chi tiết nhiệm vụ</h1>
        </div>
      </header>
      <div className={styles.taskWorkspace}>
        {task && incident && state ? (
          <>
            <VolunteerTaskDetails
              key={task.publicId}
              incident={incident}
              state={state}
              location={location}
              verificationPublicId={task.publicId}
              instruction={task.instruction}
              deadlineAt={task.dueAt ?? task.issue.dueAt}
              onTaskChanged={(updated) => {
                if (updated) setTask(updated);
                else void loadTask();
              }}
            />
            {Number.isFinite(incident.lat) && Number.isFinite(incident.lng) && (
              <section className={styles.mapPanel} aria-label="Bản đồ vị trí sự cố">
                <h2>Bản đồ vị trí sự cố</h2>
                <TaskLocationMap
                  compact
                  items={[incident]}
                  viewport={{ lat: incident.lat, lng: incident.lng, zoom: 16 }}
                />
              </section>
            )}
          </>
        ) : (
          <p className={portal.localPanel} role="status">
            {!isLoaded
              ? "Đang tải nhiệm vụ…"
              : loadError || "Nhiệm vụ này hiện không dành cho bạn hoặc đã thay đổi trạng thái."}
          </p>
        )}
      </div>
    </main>
  );
}
