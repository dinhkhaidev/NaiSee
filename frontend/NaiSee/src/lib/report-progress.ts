import type { Incident, WorkflowStage } from "@/types/incident";

export function getAdditionalSupportCount(total: number): number {
  return Math.max(0, total - 1);
}

export const REPORT_PROGRESS_LABELS = {
  waiting: "Chờ tiếp nhận",
  received: "Đã tiếp nhận",
  verifying: "Đang xác minh",
  assigned: "Đã phân công",
  working: "Đang xử lý",
  reviewing: "Chờ duyệt kết quả",
  resolved: "Đã xử lý",
  needs_information: "Cần bổ sung thông tin",
  not_accepted: "Không tiếp nhận",
} as const;

export type ReportProgress = keyof typeof REPORT_PROGRESS_LABELS;

const stageProgress: Partial<Record<WorkflowStage, ReportProgress>> = {
  unassigned: "waiting",
  received: "received",
  verification_requested: "verifying",
  volunteer_assigned: "verifying",
  verification_submitted: "verifying",
  department_assigned: "assigned",
  work_accepted: "working",
  resolution_submitted: "reviewing",
  resolution_review: "reviewing",
  completed: "resolved",
  reopened: "working",
  needs_information: "needs_information",
  not_accepted: "not_accepted",
};

export function getReportProgress(report: Incident): ReportProgress {
  return stageProgress[report.stage] ?? ({
    new: "waiting", verifying: "verifying", in_progress: "working", resolved: "resolved", reopened: "working",
  } as const)[report.status];
}

export function getPublicReportStatus(report: { status: string; stage?: string }) {
  if (report.status === "resolved") return "Đã xử lý";
  if (report.stage === "department_assigned") return "Đã phân công";
  return "Đang xử lý";
}

const localDay = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh",
});
const localTime = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Ho_Chi_Minh",
});

export function formatReportDate(value: string) {
  const time = Date.parse(value);
  return Number.isFinite(time) ? `${localDay.format(time)} ${localTime.format(time)}` : "";
}

export function getPublicReportTimeline(report: Incident) {
  const events = [...(report.auditLogs ?? [])].sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp),
  );
  const accepted =
    events.find(
      (event) =>
        event.newStage === "received" ||
        event.action === "TIẾP NHẬN PHẢN ÁNH" ||
        event.action === "RECEIVED",
    ) ??
    events.find(
      (event) =>
        event.newStage === "department_assigned" ||
        event.newStage === "work_accepted" ||
        event.action === "ASSIGNED",
    );
  const resolved = report.status === "resolved";
  return [
    { label: "Gửi phản ánh", date: report.createdAt, detail: "Người dân" },
    { label: "Tiếp nhận & xử lý", date: accepted?.timestamp, detail: report.assignedUnit },
    {
      label: resolved ? "Đã xử lý" : "Kết quả xử lý",
      date: resolved ? report.resolvedAt : undefined,
      detail: resolved ? undefined : "Chưa có kết quả công khai",
      pending: !resolved,
    },
  ];
}

const plannedSteps = {
  received: "Tiếp nhận phản ánh",
  verifying: "Xác minh hiện trường",
  assigned: "Phân công xử lý",
  working: "Xử lý hiện trường",
  reviewing: "Duyệt kết quả",
  resolved: "Hoàn tất xử lý",
} as const;
const mainSteps = Object.keys(plannedSteps) as (keyof typeof plannedSteps)[];
const stepRank = (key: ReportProgress) => mainSteps.findIndex((step) => step === key);

export function getReportTimeline(report: Incident) {
  const steps: {
    key?: ReportProgress;
    label: string;
    date: string;
    responsibility: string;
    state?: "current" | "pending" | "missing";
  }[] = [{ label: "Đã gửi phản ánh", date: report.createdAt, responsibility: "Người gửi phản ánh" }];
  const departments = (report.assignments ?? []).filter((item) => item.assigneeType === "department")
    .sort((a, b) => b.assignedAt.localeCompare(a.assignedAt));

  function add(key: ReportProgress, date: string) {
    const label = REPORT_PROGRESS_LABELS[key];
    const assignment = date ? departments.find((item) => item.assignedAt <= date) : departments[0];
    const unit = assignment?.assigneeName ?? (date && departments.length > 0 ? undefined : report.assignedUnit);
    const responsibility = ({
      waiting: "Cán bộ tiếp nhận",
      received: "Cán bộ tiếp nhận",
      verifying: "Phường kiểm tra vị trí và hiện trạng",
      assigned: unit ? `Giao cho ${unit}` : "Cán bộ phân công đơn vị xử lý",
      working: unit ?? "Đơn vị phụ trách",
      reviewing: "Chờ cán bộ kiểm tra kết quả",
      resolved: "Cán bộ đã duyệt kết quả",
      needs_information: "Chờ người gửi bổ sung",
      not_accepted: "Cán bộ tiếp nhận",
    } satisfies Record<ReportProgress, string>)[key];
    const last = steps.at(-1);
    if (label !== last?.label || (date && responsibility !== last.responsibility)) {
      steps.push({ key, label, date, responsibility });
    }
  }
  for (const event of [...(report.auditLogs ?? [])].reverse().sort((a, b) => a.timestamp.localeCompare(b.timestamp))) {
    const key = event.newStage ? stageProgress[event.newStage] : undefined;
    if (key && key !== "waiting") add(key, event.timestamp);
  }
  const current = getReportProgress(report);
  add(current, current === "resolved" && report.resolvedAt ? report.resolvedAt : "");
  steps[steps.length - 1].state = "current";
  if (current === "not_accepted") return steps;

  const recordedRank = steps.reduce((highest, step) =>
    Math.max(highest, step.key ? stepRank(step.key) : -1), -1);
  const currentRank = stepRank(current);
  const boundary = current === "needs_information" ? recordedRank : currentRank;

  for (const [rank, key] of mainSteps.entries()) {
    if (rank <= boundary) {
      if (steps.some((step) => step.key === key)) continue;
      const next = steps.findIndex((step) => step.key && stepRank(step.key) > rank);
      steps.splice(next === -1 ? steps.length - 1 : next, 0, {
        key, label: plannedSteps[key], date: "",
        responsibility: key === "verifying" ? "Chỉ thực hiện khi cần" : "Chưa có mốc ghi nhận",
        state: "missing",
      });
    } else {
      steps.push({
        key, label: plannedSteps[key], date: "",
        responsibility: key === "verifying" ? "Chỉ thực hiện khi cần" : "Chưa tới bước này",
        state: "pending",
      });
    }
  }
  return steps;
}
