import type { VerificationTaskDto } from "@/services/verifications.service";
import type { Incident, VerificationResult } from "@/types/incident";

export const TASK_LABELS = {
  available: "Có thể nhận",
  assigned: "Được giao",
  accepted: "Đã nhận",
  inProgress: "Đang thực hiện",
  submitted: "Chờ kiểm tra kết quả",
  needsRevision: "Cần bổ sung kết quả",
  completed: "Hoàn thành xác minh",
  unsafe: "Cần cán bộ điều phối",
} as const;

export type VolunteerTaskState = keyof typeof TASK_LABELS;

export const VERIFICATION_LABELS: Record<VerificationResult, string> = {
  still_exists: "Vấn đề vẫn tồn tại",
  already_resolved: "Vấn đề không còn tồn tại",
  not_found_or_unclear: "Chưa đủ thông tin xác minh",
};

export function getTaskStateFromVerificationDto(task: VerificationTaskDto): VolunteerTaskState | null {
  if (task.status === "COMPLETED") {
    return task.claimedByMe ? "completed" : null;
  }
  if (task.status === "OPEN") {
    return "available";
  }
  if (task.status === "IN_PROGRESS") {
    return task.claimedByMe ? "inProgress" : null;
  }
  return null;
}

export function getVolunteerAssignment(incident: Incident) {
  return incident.assignments.find(({ assigneeType }) => assigneeType === "volunteer");
}

export function getVolunteerTaskState(incident: Incident, volunteerId: string): VolunteerTaskState | null {
  const { stage, status, verification, assignedVolunteerId } = incident;
  const ownsTask = Boolean(volunteerId) && assignedVolunteerId === volunteerId;
  const assignment = getVolunteerAssignment(incident);
  const ownsResult = Boolean(volunteerId) && verification?.volunteerId === volunteerId
    && !(assignment && Date.parse(assignment.assignedAt) > Date.parse(verification.submittedAt));

  if (ownsResult && verification?.status === "approved") return "completed";
  if (ownsResult && verification?.status === "submitted") return "submitted";
  if (status === "resolved" || stage === "not_accepted" || incident.isDuplicate) return null;
  if (incident.severity === "critical") return ownsTask ? "unsafe" : null;
  if (ownsTask && ownsResult && verification?.status === "rejected" &&
    (stage === "verification_submitted" || stage === "volunteer_assigned")) return "needsRevision";
  if (stage === "verification_requested" && !assignedVolunteerId) return "available";
  if (stage !== "volunteer_assigned" || !ownsTask) return null;

  if (assignment?.assigneeId === volunteerId && assignment.status === "assigned") return "assigned";
  return assignment?.assigneeId === volunteerId && assignment.status === "in_progress" ? "inProgress" : "accepted";
}
