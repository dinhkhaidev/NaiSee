import type { Incident } from "@/types/incident";
import { getVolunteerAssignment } from "@/lib/volunteer-task";

export const casePhases = ["Tiếp nhận", "Xác minh", "Phân công", "Theo dõi xử lý", "Kết quả"] as const;
export type CasePhase = 0 | 1 | 2 | 3 | 4;

export function canChooseVerification(incident: Incident) {
  return incident.severity !== "critical";
}

export function getCasePhase(incident: Incident): CasePhase {
  switch (incident.stage) {
    case "unassigned": case "needs_information": case "not_accepted": return 0;
    case "verification_requested": case "volunteer_assigned": case "verification_submitted": return 1;
    case "received": case "reopened": return 2;
    case "department_assigned": case "work_accepted": return 3;
    default: return 4;
  }
}

export function caseIsClosed(incident: Incident) {
  return incident.status === "resolved" || incident.stage === "completed" || incident.stage === "not_accepted";
}

export function getCaseDeadline(incident: Incident) {
  if (caseIsClosed(incident)) return null;
  const verifying = getCasePhase(incident) === 1;
  const value = verifying ? getVolunteerAssignment(incident)?.deadlineAt : incident.deadlineAt;
  const time = Date.parse(value ?? "");
  return { value, time, label: verifying ? "Hạn xác minh" : "Thời hạn xử lý" };
}

export function getCaseActionLabel(incident: Incident, now: number) {
  switch (incident.stage) {
    case "unassigned": return "Tiếp nhận";
    case "needs_information": return "Xem yêu cầu bổ sung";
    case "not_accepted": return "Xem lý do";
    case "received": return canChooseVerification(incident) ? "Chọn hướng xử lý" : "Phân công xử lý";
    case "reopened": return "Phân công xử lý";
    case "verification_requested": return "Điều phối xác minh";
    case "volunteer_assigned": return "Xem xác minh";
    case "verification_submitted": return "Xem kết quả xác minh";
    case "department_assigned": return "Kiểm tra tiến độ";
    case "work_accepted": return Number.isFinite(getCaseDeadline(incident)?.time) && (getCaseDeadline(incident)?.time ?? 0) < now
      ? "Kiểm tra tiến độ" : "Cập nhật kết quả";
    case "resolution_submitted": case "resolution_review": return "Xác nhận kết quả";
    default: return "Xem kết quả";
  }
}

export function caseDetailsHref(id: string, listHref?: string) {
  const path = `/admin/reports/${encodeURIComponent(id)}`;
  if (!listHref) return path;
  return path + "?" + new URLSearchParams({ from: listHref + "#case-" + encodeURIComponent(id) });
}

export function caseListReturn(value: string | null) {
  if (value && /^\/admin\/reports(?:\?|#|$)/.test(value)) return value;
  return "/admin/reports";
}

export function casePhotoCount(incident: Incident) {
  return Number(Boolean(incident.imageUrl)) + (incident.supportEvidence?.filter(({ photo }) => photo).length ?? 0);
}

const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

export function formatCaseDate(value?: string) {
  const time = Date.parse(value ?? "");
  return Number.isFinite(time) ? dateTime.format(time) : "Chưa ghi thời điểm";
}

export function formatCaseDeadline(incident: Incident, now: number) {
  const deadline = getCaseDeadline(incident);
  if (!deadline) return { title: "", text: incident.stage === "not_accepted" ? "Đã kết thúc" : "Đã xử lý", overdue: false, soon: false };
  if (!deadline.value || !Number.isFinite(deadline.time)) return { title: deadline.label, text: "Chưa có hạn", overdue: false, soon: false };
  const minutes = Math.floor(Math.abs(deadline.time - now) / 60_000);
  const duration = minutes >= 60 ? `${Math.floor(minutes / 60)} giờ` : minutes > 0 ? `${minutes} phút` : "dưới 1 phút";
  const overdue = deadline.time < now;
  const soon = !overdue && deadline.time - now <= 6 * 3_600_000;
  return { title: deadline.label, text: `${overdue ? "Quá hạn" : "Còn"} ${duration}`, overdue, soon };
}
