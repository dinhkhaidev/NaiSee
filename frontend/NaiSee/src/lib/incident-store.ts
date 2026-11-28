"use client";

import {
  Incident,
  IncidentCategory,
  IncidentImageSuggestion,
  IncidentStatus,
  IncidentSeverity,
  WorkflowStage,
  VerificationEvidence,
  AssignmentRecord,
  AuditLogItem,
  IncidentFeedback,
  IssueEvidence,
  OfflineReportQueueItem,
} from "@/types/incident";
import { DEMO_INCIDENTS, TRAN_BIEN_CENTER } from "./incidents-data";
import { isPublicIncident } from "./public-incidents";
import { getVolunteerAssignment, getVolunteerTaskState } from "./volunteer-task";

export const CATEGORY_LABELS: Record<IncidentCategory, string> = {
  waste: "Rác thải",
  streetlight: "Đèn chiếu sáng",
  flooding: "Ngập úng",
  road: "Mặt đường / Ổ gà",
  other: "Vấn đề khác",
};

export const STATUS_LABELS: Record<IncidentStatus, string> = {
  new: "Chờ tiếp nhận",
  verifying: "Đang xác minh",
  in_progress: "Đang xử lý",
  resolved: "Đã xử lý",
  reopened: "Đã mở lại",
};

export const STAGE_LABELS: Record<WorkflowStage, string> = {
  unassigned: "Chờ điều phối",
  received: "Đã tiếp nhận",
  needs_information: "Cần bổ sung thông tin",
  not_accepted: "Không tiếp nhận",
  verification_requested: "Cần tình nguyện viên thẩm tra",
  volunteer_assigned: "Tình nguyện viên đã nhận việc",
  verification_submitted: "Đã có báo cáo thẩm tra",
  department_assigned: "Đã giao đơn vị chuyên trách",
  work_accepted: "Đang thi công hiện trường",
  resolution_submitted: "Đã nộp ảnh nghiệm thu Sau",
  resolution_review: "Hội đồng đang đối soát",
  completed: "Nghiệm thu hoàn tất",
  reopened: "Người dân yêu cầu mở lại",
};

export function getOfficerStageLabel(incident: Incident) {
  if (incident.stage === "received" && !incident.assignedUnit) return "Chờ phân công";
  return STAGE_LABELS[incident.stage] || STATUS_LABELS[incident.status];
}

export function formatOfficerAuditLog(log: AuditLogItem) {
  const action = log.action === "NGHIỆM THU HOÀN TẤT" ? "XÁC NHẬN KẾT QUẢ XỬ LÝ"
    : log.action === "NỘP HỒ SƠ NGHIỆM THU" ? "GỬI KẾT QUẢ XỬ LÝ" : log.action;
  return {
    action,
    details: log.details.replace("Thời hạn cam kết SLA:", "Thời hạn xử lý")
      .replace(/^Đã gửi đánh giá nghiệm thu\.$/, "Đã gửi đánh giá kết quả xử lý."),
  };
}

export const DEFAULT_SLA_HOURS: Record<IncidentCategory, number> = {
  flooding: 12,    // Khẩn cấp ngập lụt
  streetlight: 24, // Chiếu sáng an toàn ban đêm
  waste: 48,       // Môi trường đô thị
  road: 72,        // Sửa chữa đường nhựa, ổ gà
  other: 72,
};

const STORAGE_KEY = "cham_pho_incidents_v2";
const SUPPORTER_STORAGE_KEY = "cham_pho_user_supports_v2";
const OFFLINE_QUEUE_KEY = "cham_pho_offline_queue_v2";
const MY_REPORTS_KEY = "cham_pho_my_reported_codes_v2";

export function isOpenForEvidence(incident: Incident): boolean {
  return incident.status !== "resolved" && incident.stage !== "not_accepted" && !incident.isDuplicate;
}

export type MyReportEntry = { incident: Incident; kind: "sent" | "joined"; participatedAt?: string };

// Geodesic distance in meters using Haversine formula
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // metres
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

// SLA calculation helper
export function getIncidentSlaStatus(incident: Incident) {
  const now = new Date().getTime();
  const deadline = new Date(incident.deadlineAt).getTime();
  const diffMs = deadline - now;
  const isResolved = incident.status === "resolved";
  const isOverdue = !isResolved && diffMs < 0;

  const hoursRemaining = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60)));
  const minutesRemaining = Math.max(0, Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60)));

  return {
    isOverdue,
    isResolved,
    hoursRemaining,
    minutesRemaining,
    totalRemainingMs: diffMs,
    formatted: isResolved
      ? "Đã đóng đúng hạn"
      : isOverdue
      ? `Quá hạn ${Math.abs(Math.floor(diffMs / (1000 * 60 * 60)))}h`
      : `${hoursRemaining}h ${minutesRemaining}m còn lại`,
  };
}

// Seed initialization
function buildSeedIncidents(): Incident[] {
  return DEMO_INCIDENTS.map((item, index) => {
    const category = item.category as IncidentCategory;
    const slaHours = DEFAULT_SLA_HOURS[category] || 48;
    const createdDate = new Date(item.createdAt);
    const deadlineDate = new Date(createdDate.getTime() + slaHours * 60 * 60 * 1000);

    let status: IncidentStatus = item.status === "overdue" ? "in_progress" : (item.status as IncidentStatus);
    let stage: WorkflowStage = "unassigned";

    if (status === "resolved") {
      stage = "completed";
    } else if (status === "in_progress") {
      stage = "work_accepted";
    } else {
      stage = "unassigned";
    }

    // Specific operational setups for rich live demo
    if (item.id === "cp-001") {
      // Highlight: Verification requested, ready for volunteer to claim!
      status = "verifying";
      stage = "verification_requested";
    } else if (item.id === "cp-002") {
      // Duplicate of cp-001
      status = "verifying";
      stage = "verification_requested";
    } else if (item.id === "cp-022") {
      // High severity streetlight: Department assigned
      status = "in_progress";
      stage = "department_assigned";
    }

    const assignments: AssignmentRecord[] = [];
    if (item.assignedUnit) {
      assignments.push({
        id: `asg-${item.id}-dept`,
        incidentId: item.id,
        assigneeType: "department",
        assigneeId: "unit-01",
        assigneeName: item.assignedUnit,
        assignedBy: "Vũ Hải Đăng (Cán bộ phụ trách)",
        status: status === "resolved" ? "completed" : "in_progress",
        assignedAt: item.updatedAt || item.createdAt,
        deadlineAt: deadlineDate.toISOString(),
      });
    }

    const auditLogs: AuditLogItem[] = [
      {
        id: `log-${item.id}-init`,
        incidentId: item.id,
        actorName: "Hệ thống AI NaiSee",
        actorRole: "system",
        action: "TIẾP NHẬN BÁO CÁO",
        newStatus: "new",
        newStage: "unassigned",
        details: `Nhận phản ánh hiện trường. AI xác định danh mục ${CATEGORY_LABELS[category]}, mức độ ${item.severity}. Tọa độ ${item.lat}, ${item.lng}.`,
        timestamp: item.createdAt,
      },
    ];

    if (item.confirmationsCount > 1) {
      auditLogs.push({
        id: `log-${item.id}-support`,
        incidentId: item.id,
        actorName: "Cộng đồng Phường Trấn Biên",
        actorRole: "citizen",
        action: "ĐỒNG THUẬN CỘNG ĐỒNG",
        details: `Có thêm ${item.confirmationsCount - 1} công dân xác nhận sự cố tại khu vực.`,
        timestamp: item.updatedAt || item.createdAt,
      });
    }

    if (item.status === "resolved") {
      auditLogs.push({
        id: `log-${item.id}-resolve`,
        incidentId: item.id,
        actorName: "UBND Phường Trấn Biên",
        actorRole: "officer",
        action: "NGHIỆM THU HOÀN TẤT",
        previousStatus: "in_progress",
        newStatus: "resolved",
        previousStage: "resolution_review",
        newStage: "completed",
        details: `Đơn vị ${item.assignedUnit || "chuyên trách"} đã xử lý xong. Cán bộ đối soát ảnh hiện trường đạt yêu cầu và phát hành lên bản đồ công khai.`,
        timestamp: item.resolvedAt || item.updatedAt || item.createdAt,
      });
    }

    // Default sample verification for one item to demonstrate verification evidence
    let verification: VerificationEvidence | undefined = undefined;
    if (item.id === "cp-003") {
      verification = {
        id: `ver-${item.id}`,
        incidentId: item.id,
        volunteerId: "vol-01",
        volunteerName: "Nguyễn Minh Khoa (Đoàn viên KP1)",
        volunteerPhone: "0912***456",
        result: "still_exists",
        notes: "Đã đến tận nơi kiểm tra lúc 10h15. Thùng rác composite bị gãy nắp đúng như mô tả, rác tràn chắn cống rãnh.",
        evidenceImageUrl: item.imageUrl || "https://res.cloudinary.com/dbiu6tmkw/image/upload/v1795617676/naisee/before/seed-waste-overflow.jpg",
        verifiedLat: item.lat + 0.0001,
        verifiedLng: item.lng + 0.0001,
        submittedAt: "2026-11-19T10:30:00Z",
        status: "approved",
      };
    }

    return {
      id: item.id,
      code: item.code,
      title: item.title,
      description: item.description,
      category,
      categoryLabel: CATEGORY_LABELS[category],
      status,
      statusLabel: STATUS_LABELS[status],
      stage,
      stageLabel: STAGE_LABELS[stage],
      severity: (item.severity as IncidentSeverity) || "medium",
      lat: item.lat,
      lng: item.lng,
      address: item.address,
      neighborhood: item.neighborhood || "Khu phố 1",
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      resolvedAt: item.resolvedAt,
      assignedUnit: item.assignedUnit,
      confirmationsCount: item.confirmationsCount || 1,
      isDuplicate: item.isDuplicate,
      duplicateOfId: item.duplicateOfId,
      imageUrl: item.imageUrl,
      resolvedImageUrl: item.resolvedImageUrl,
      officialResponse: item.status === "resolved" ? "Đơn vị môi trường và hạ tầng đã hoàn thành xử lý triệt để, thu dọn mặt bằng sạch đẹp." : undefined,
      slaHours,
      deadlineAt: deadlineDate.toISOString(),
      verification,
      assignments,
      auditLogs,
      feedback: item.status === "resolved" ? [
        {
          id: `fb-${item.id}`,
          incidentId: item.id,
          rating: 5,
          comment: "Cán bộ và đội môi trường xử lý rất nhanh, sạch sẽ. Cảm ơn phường!",
          isReopenRequest: false,
          submittedAt: item.resolvedAt || item.updatedAt,
        }
      ] : [],
    };
  });
}

// Client Store Manager
class IncidentStore {
  private cache: Incident[] | null = null;

  private isClient(): boolean {
    return typeof window !== "undefined";
  }

  private notify() {
    if (this.isClient()) {
      window.dispatchEvent(new CustomEvent("cham-pho-store-update"));
    }
  }

  public getIncidents(): Incident[] {
    if (!this.isClient()) {
      return buildSeedIncidents();
    }

    if (this.cache) return this.cache;

    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        this.cache = JSON.parse(raw);
        return this.cache!;
      } catch (e) {
        console.error("Failed to parse stored incidents, re-seeding", e);
      }
    }

    const seeded = buildSeedIncidents();
    this.cache = seeded;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }

  private saveIncidents(incidents: Incident[]) {
    if (this.isClient()) localStorage.setItem(STORAGE_KEY, JSON.stringify(incidents));
    this.cache = [...incidents];
    if (this.isClient()) this.notify();
  }

  public getIncidentById(idOrCode: string): Incident | undefined {
    const list = this.getIncidents();
    return list.find(
      (item) =>
        item.id.toLowerCase() === idOrCode.toLowerCase() ||
        item.code.toLowerCase() === idOrCode.toLowerCase()
    );
  }

  // Find duplicates within 50m radius
  public findNearbyDuplicates(lat: number, lng: number, radiusMeters = 50, reporterSession?: string) {
    const list = this.getIncidents();
    const matches: { incident: Incident; distanceMeters: number }[] = [];
    const legacySent = reporterSession && this.isClient() ? this.readLocalList(MY_REPORTS_KEY) : [];
    const legacyJoined = reporterSession && this.isClient() ? this.readLocalList(SUPPORTER_STORAGE_KEY) : [];

    for (const inc of list) {
      if (!isOpenForEvidence(inc)) continue;
      const dist = calculateDistanceMeters(lat, lng, inc.lat, inc.lng);
      if (dist <= radiusMeters && (isPublicIncident(inc) || Boolean(reporterSession && (
        inc.reporterSession === reporterSession || (!inc.reporterSession && legacySent.includes(inc.code))
        || this.getParticipation(inc, reporterSession, legacyJoined)
      )))) {
        matches.push({ incident: inc, distanceMeters: dist });
      }
    }

    return matches.sort((a, b) => a.distanceMeters - b.distanceMeters);
  }

  // Create new report
  public createReport(data: {
    title: string;
    description: string;
    category: IncidentCategory;
    severity: IncidentSeverity;
    lat: number;
    lng: number;
    address: string;
    neighborhood: string;
    imageUrl?: string;
    imageSuggestion?: IncidentImageSuggestion;
    reporterSession?: string;
    reporterPhone?: string;
  }): Incident {
    const incidents = this.getIncidents();
    const count = incidents.length + 1;
    const code = `CP-2026-${String(820 + count).padStart(4, "0")}`;
    const id = `cp-custom-${Date.now()}`;
    const now = new Date().toISOString();
    const slaHours = DEFAULT_SLA_HOURS[data.category] || 48;
    const deadlineAt = new Date(Date.now() + slaHours * 60 * 60 * 1000).toISOString();

    const newIncident: Incident = {
      id,
      code,
      title: data.title,
      description: data.description,
      category: data.category,
      categoryLabel: CATEGORY_LABELS[data.category],
      status: "new",
      statusLabel: STATUS_LABELS["new"],
      stage: "unassigned",
      stageLabel: STAGE_LABELS["unassigned"],
      severity: data.severity,
      lat: data.lat,
      lng: data.lng,
      address: data.address,
      neighborhood: data.neighborhood,
      createdAt: now,
      updatedAt: now,
      confirmationsCount: 1,
      imageUrl: data.imageUrl,
      imageSuggestion: data.imageSuggestion,
      slaHours,
      deadlineAt,
      assignments: [],
      reporterSession: data.reporterSession,
      reporterPhone: data.reporterPhone,
      auditLogs: [
        {
          id: `log-${id}-init`,
          incidentId: id,
          actorName: "Người dân (Khách phản ánh)",
          actorRole: "citizen",
          action: "GỬI PHẢN ÁNH THÀNH CÔNG",
          newStatus: "new",
          newStage: "unassigned",
          details: `Phản ánh sự cố qua ứng dụng di động. Tọa độ GPS: [${data.lat.toFixed(4)}, ${data.lng.toFixed(4)}].`,
          timestamp: now,
        },
      ],
      feedback: [],
    };

    // Prepend new incident so it appears immediately at top of CRM & feeds
    const updated = [newIncident, ...incidents];
    this.saveIncidents(updated);

    // Save code to local user's my-reports list
    if (data.reporterSession !== (this.isClient() ? localStorage.getItem("cp_guest_session_id") : null)) {
      this.addCodeToMyReports(code);
    }

    return newIncident;
  }

  private readLocalList(key: string): string[] {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
    } catch {
      return [];
    }
  }

  private getParticipation(
    issue: Incident, session: string, legacyKeys = this.readLocalList(SUPPORTER_STORAGE_KEY)
  ): { session: string; joinedAt?: string } | undefined {
    const existing = issue.supportParticipants?.find((entry) => entry.session === session);
    if (existing) return existing;
    if (legacyKeys.includes(`${issue.id}:${session}`)) return { session };
    const evidence = issue.supportEvidence?.find((entry) => entry.session === session);
    return evidence ? { session, joinedAt: evidence.submittedAt } : undefined;
  }

  public getMyReportEntries(): MyReportEntry[] {
    if (!this.isClient()) return [];
    const session = localStorage.getItem("cp_guest_session_id");
    const legacySent = this.readLocalList(MY_REPORTS_KEY);
    const legacyJoined = this.readLocalList(SUPPORTER_STORAGE_KEY);
    return this.getIncidents().flatMap<MyReportEntry>((incident) => {
      if (session && incident.reporterSession === session) {
        return [{ incident, kind: "sent", participatedAt: incident.createdAt }];
      }
      const participation = session ? this.getParticipation(incident, session, legacyJoined) : undefined;
      if (participation) return [{ incident, kind: "joined", participatedAt: participation.joinedAt }];
      if (!incident.reporterSession && legacySent.includes(incident.code)) {
        return [{ incident, kind: "sent", participatedAt: incident.createdAt }];
      }
      return [];
    });
  }

  public recordSupportWithEvidence(
    incidentId: string, session: string, evidence: Omit<IssueEvidence, "session" | "submittedAt">, join: boolean
  ): Incident | null {
    if (!this.isClient() || !session || session !== localStorage.getItem("cp_guest_session_id") || !evidence.photo) return null;
    const incidents = this.getIncidents();
    const issue = incidents.find((item) => item.id === incidentId);
    if (!issue || !isOpenForEvidence(issue)) return null;
    const owner = issue.reporterSession === session
      || (!issue.reporterSession && this.readLocalList(MY_REPORTS_KEY).includes(issue.code));
    const participation = this.getParticipation(issue, session);
    const alreadyCounted = owner || Boolean(participation);
    if (!alreadyCounted && (!join || !isPublicIncident(issue) || !sessionStorage.getItem("cp_verified_citizen_phone"))) return null;
    const entries = issue.supportEvidence ?? [];
    const note = evidence.note?.trim();
    const location = evidence.location;
    if (entries.some((entry) => entry.session === session && entry.photo === evidence.photo
      && (entry.note ?? "") === (note ?? "") && entry.location?.lat === location?.lat
      && entry.location?.lng === location?.lng && entry.location?.address === location?.address)) return issue;
    const submittedAt = new Date().toISOString();
    const audit: AuditLogItem = {
      id: `log-${issue.id}-evidence-${submittedAt}`,
      incidentId: issue.id,
      actorName: "Người dân",
      actorRole: "citizen",
      action: alreadyCounted ? "BỔ SUNG ẢNH HIỆN TRƯỜNG" : "GHI NHẬN CÙNG GẶP SỰ CỐ",
      details: "Đã nhận ảnh hiện trường để cán bộ xem xét.",
      timestamp: submittedAt,
    };
    const updated: Incident = {
      ...issue,
      confirmationsCount: issue.confirmationsCount + (alreadyCounted ? 0 : 1),
      updatedAt: submittedAt,
      supportParticipants: owner || issue.supportParticipants?.some((entry) => entry.session === session)
        ? issue.supportParticipants
        : [...(issue.supportParticipants ?? []), participation ?? { session, joinedAt: submittedAt }],
      supportEvidence: [...entries, { session, photo: evidence.photo, submittedAt, note, location }],
      auditLogs: [audit, ...(issue.auditLogs ?? [])],
    };
    this.saveIncidents(incidents.map((item) => item.id === incidentId ? updated : item));
    return updated;
  }

  private recordStage(incident: Incident, stage: WorkflowStage, action: string, actorName: string,
    actorRole: AuditLogItem["actorRole"], details: string) {
    const now = new Date().toISOString();
    incident.auditLogs.unshift({
      id: `log-${incident.id}-${stage}-${now}`,
      incidentId: incident.id,
      actorName,
      actorRole,
      action,
      previousStage: incident.stage,
      newStage: stage,
      details,
      timestamp: now,
    });
    incident.stage = stage;
    incident.stageLabel = STAGE_LABELS[stage];
    incident.updatedAt = now;
  }

  public acceptReport(id: string, officer: string): Incident | null {
    const incidents = this.getIncidents();
    const report = incidents.find((item) => item.id === id);
    if (!report || report.status !== "new" || report.stage !== "unassigned") return null;
    this.recordStage(report, "received", "TIẾP NHẬN PHẢN ÁNH", officer, "officer", "Cán bộ đã tiếp nhận hồ sơ.");
    this.saveIncidents(incidents);
    return report;
  }

  public updateReportIntake(id: string, officer: string, stage: "needs_information" | "not_accepted", reason: string): Incident | null {
    const incidents = this.getIncidents();
    const report = incidents.find((item) => item.id === id);
    const note = reason.trim();
    if (!report || !note || !["unassigned", "received", "verification_requested", "volunteer_assigned", "verification_submitted", "needs_information"].includes(report.stage)
      || (report.stage === "needs_information" && stage === "needs_information")) return null;
    report.intakeNote = note;
    report.status = "new";
    report.statusLabel = STATUS_LABELS.new;
    this.recordStage(report, stage, stage === "needs_information" ? "YÊU CẦU BỔ SUNG" : "KHÔNG TIẾP NHẬN", officer, "officer", note);
    this.saveIncidents(incidents);
    return report;
  }

  public supplementReport(id: string, value: string): Incident | null {
    const incidents = this.getIncidents();
    const report = incidents.find((item) => item.id === id);
    const text = value.trim();
    if (!report || !text || report.stage !== "needs_information"
      || !this.getMyReportEntries().some((entry) => entry.incident.id === id && entry.kind === "sent")) return null;
    this.recordStage(report, "received", "ĐÃ BỔ SUNG THÔNG TIN", "Người gửi phản ánh", "citizen", text);
    report.supplement = { text, submittedAt: report.updatedAt };
    this.saveIncidents(incidents);
    return report;
  }

  public startDepartmentWork(id: string, operator: string): Incident | null {
    const incidents = this.getIncidents();
    const report = incidents.find((item) => item.id === id);
    if (!report || report.status !== "in_progress" || report.stage !== "department_assigned") return null;
    const assignment = report.assignments.find((item) => item.assigneeType === "department");
    if (assignment) assignment.status = "in_progress";
    this.recordStage(report, "work_accepted", "BẮT ĐẦU XỬ LÝ", operator, "officer", "Đã cập nhật việc đơn vị bắt đầu xử lý.");
    this.saveIncidents(incidents);
    return report;
  }

  public returnResolutionWork(id: string, officer: string, reason: string): Incident | null {
    const incidents = this.getIncidents();
    const report = incidents.find((item) => item.id === id);
    if (!report || report.status !== "in_progress" || !["resolution_submitted", "resolution_review"].includes(report.stage) || !reason.trim()) return null;
    this.recordStage(report, "work_accepted", "YÊU CẦU XỬ LÝ LẠI", officer, "officer", reason.trim());
    this.saveIncidents(incidents);
    return report;
  }

  // Officer dispatches volunteer verification
  public requestVolunteerVerification(
    incidentId: string,
    officerName: string,
    notes: string,
    targetVolunteer?: { id: string; name: string }
  ): Incident | null {
    const incidents = this.getIncidents();
    const incident = incidents.find((i) => i.id === incidentId);
    if (!incident || ["completed", "not_accepted"].includes(incident.stage)) return null;

    const now = new Date().toISOString();
    const previousStatus = incident.status;
    const previousStage = incident.stage;
    if (previousStage === "unassigned") {
      this.recordStage(incident, "received", "TIẾP NHẬN PHẢN ÁNH", officerName, "officer", "Cán bộ tiếp nhận trước khi yêu cầu xác minh.");
    }

    const nextStage = targetVolunteer ? "volunteer_assigned" : "verification_requested";
    incident.assignedVolunteerId = targetVolunteer?.id;
    incident.assignedVolunteerName = targetVolunteer?.name;
    if (incident.status === "new") {
      incident.status = "verifying";
      incident.statusLabel = STATUS_LABELS["verifying"];
    }
    if (["unassigned", "received", "verification_requested", "volunteer_assigned"].includes(incident.stage)) {
      incident.stage = nextStage;
      incident.stageLabel = STAGE_LABELS[nextStage];
    }
    incident.updatedAt = now;

    incident.assignments.unshift({
      id: `asg-${incident.id}-vol-req-${Date.now()}`,
      incidentId: incident.id,
      assigneeType: "volunteer",
      assigneeId: targetVolunteer?.id || "open-volunteer-pool",
      assigneeName: targetVolunteer?.name || "Đội Thanh niên Tình nguyện Trấn Biên",
      assignedBy: officerName,
      notes: notes || "Kiểm tra thực tế hiện trường và gửi ảnh xác minh",
      status: "assigned",
      assignedAt: now,
    });

    incident.auditLogs.unshift({
      id: `log-${incident.id}-vol-req-${Date.now()}`,
      incidentId: incident.id,
      actorName: officerName,
      actorRole: "officer",
      action: targetVolunteer ? "GIAO TÌNH NGUYỆN VIÊN XÁC MINH" : "YÊU CẦU XÁC MINH HIỆN TRƯỜNG",
      previousStatus,
      newStatus: "verifying",
      previousStage: previousStage === "unassigned" ? "received" : previousStage,
      newStage: nextStage,
      details: targetVolunteer
        ? `Giao trực tiếp cho tình nguyện viên [${targetVolunteer.name}] xác minh hiện trường: "${notes || "Cần xác minh"}".`
        : `Điều phối yêu cầu thẩm tra hiện trường tới đội ngũ tình nguyện viên: "${notes || "Cần xác minh"}".`,
      timestamp: now,
    });

    this.saveIncidents(incidents);
    return incident;
  }

  // Volunteer claims task
  public claimVolunteerTask(incidentId: string, volunteerId: string, volunteerName: string): Incident | null {
    const incidents = this.getIncidents();
    const incident = incidents.find((i) => i.id === incidentId);
    if (!incident || incident.stage !== "verification_requested") return null;

    if (incident.assignedVolunteerId && incident.assignedVolunteerId !== volunteerId) {
      throw new Error("Nhiệm vụ này đã được một tình nguyện viên khác tiếp nhận!");
    }

    const now = new Date().toISOString();
    incident.assignedVolunteerId = volunteerId;
    incident.assignedVolunteerName = volunteerName;
    incident.stage = "volunteer_assigned";
    incident.stageLabel = STAGE_LABELS["volunteer_assigned"];
    incident.updatedAt = now;

    incident.auditLogs.unshift({
      id: `log-${incident.id}-claim-${Date.now()}`,
      incidentId: incident.id,
      actorName: volunteerName,
      actorRole: "volunteer",
      action: "TIẾP NHẬN NHIỆM VỤ THỰC ĐỊA",
      previousStage: "verification_requested",
      newStage: "volunteer_assigned",
      details: `Tình nguyện viên đã bấm nhận việc và đang di chuyển tới tọa độ [${incident.lat.toFixed(4)}, ${incident.lng.toFixed(4)}].`,
      timestamp: now,
    });

    this.saveIncidents(incidents);
    return incident;
  }

  public confirmVolunteerTask(incidentId: string, volunteerId: string, volunteerName: string): Incident | null {
    return this.updateVolunteerTask(incidentId, volunteerId, volunteerName, "assigned");
  }

  public startVolunteerTask(incidentId: string, volunteerId: string, volunteerName: string): Incident | null {
    return this.updateVolunteerTask(incidentId, volunteerId, volunteerName, "accepted");
  }

  private updateVolunteerTask(
    incidentId: string,
    volunteerId: string,
    volunteerName: string,
    expected: "available" | "assigned" | "accepted"
  ): Incident | null {
    const incidents = this.getIncidents();
    const incident = incidents.find((item) => item.id === incidentId);
    if (!volunteerId || !incident || getVolunteerTaskState(incident, volunteerId) !== expected) return null;

    const previousAssignment = getVolunteerAssignment(incident);
    const now = new Date().toISOString();
    const starting = expected === "accepted";
    const assignment: AssignmentRecord = {
      id: `asg-${incident.id}-vol-${now}`,
      incidentId,
      assigneeType: "volunteer",
      assigneeId: volunteerId,
      assigneeName: volunteerName,
      assignedBy: previousAssignment?.assignedBy ?? "",
      assignedAt: now,
      notes: previousAssignment?.notes,
      deadlineAt: previousAssignment?.deadlineAt,
      ...(expected !== "available" && previousAssignment?.assigneeId === volunteerId ? previousAssignment : {}),
      status: starting ? "in_progress" : "accepted",
    };
    const stage = "volunteer_assigned";
    const action = starting ? "BẮT ĐẦU XÁC MINH HIỆN TRƯỜNG" : "TIẾP NHẬN NHIỆM VỤ THỰC ĐỊA";
    const updated: Incident = {
      ...incident,
      assignedVolunteerId: volunteerId,
      assignedVolunteerName: volunteerName,
      stage,
      stageLabel: STAGE_LABELS[stage],
      updatedAt: now,
      assignments: [assignment, ...incident.assignments.filter(({ id }) => id !== assignment.id)],
      auditLogs: [{
        id: `log-${incident.id}-volunteer-${now}`,
        incidentId,
        actorName: volunteerName,
        actorRole: "volunteer",
        action,
        previousStage: incident.stage,
        newStage: stage,
        details: starting ? "Tình nguyện viên bắt đầu kiểm tra hiện trường." : "Tình nguyện viên đã xác nhận nhận nhiệm vụ.",
        timestamp: now,
      }, ...incident.auditLogs],
    };
    this.saveIncidents(incidents.map((item) => item.id === incidentId ? updated : item));
    return updated;
  }

  // Volunteer submits field evidence
  public submitVolunteerVerification(
    incidentId: string,
    data: {
      volunteerId: string;
      volunteerName: string;
      result: "still_exists" | "already_resolved" | "not_found_or_unclear";
      notes: string;
      evidenceImageUrl: string;
      verifiedLat?: number;
      verifiedLng?: number;
    }
  ): Incident | null {
    const incidents = this.getIncidents();
    const incident = incidents.find((i) => i.id === incidentId);
    if (!incident || incident.stage !== "volunteer_assigned" || incident.assignedVolunteerId !== data.volunteerId) return null;

    const now = new Date().toISOString();
    incident.verification = {
      id: `ver-${incident.id}-${Date.now()}`,
      incidentId: incident.id,
      volunteerId: data.volunteerId,
      volunteerName: data.volunteerName,
      result: data.result,
      notes: data.notes,
      evidenceImageUrl: data.evidenceImageUrl,
      verifiedLat: data.verifiedLat,
      verifiedLng: data.verifiedLng,
      submittedAt: now,
      status: "submitted",
    };

    incident.stage = "verification_submitted";
    incident.stageLabel = STAGE_LABELS["verification_submitted"];
    incident.updatedAt = now;

    const resultText =
      data.result === "still_exists"
        ? "SỰ CỐ VẪN TỒN TẠI NGOÀI THỰC ĐỊA"
        : data.result === "already_resolved"
        ? "HIỆN TRƯỜNG ĐÃ ĐƯỢC XỬ LÝ / DỌN SẠCH"
        : "CHƯA XÁC ĐỊNH RÕ / KHÔNG TÌM THẤY";

    incident.auditLogs.unshift({
      id: `log-${incident.id}-ver-sub-${Date.now()}`,
      incidentId: incident.id,
      actorName: data.volunteerName,
      actorRole: "volunteer",
      action: "NỘP BÁO CÁO THẨM TRA HIỆN TRƯỜNG",
      previousStage: "volunteer_assigned",
      newStage: "verification_submitted",
      details: `Kết quả thẩm tra: [${resultText}]. Ghi chú: "${data.notes}". Đã đính kèm ảnh bằng chứng.`,
      timestamp: now,
    });

    this.saveIncidents(incidents);
    return incident;
  }

  // Officer assigns specialized department
  public assignDepartment(
    incidentId: string,
    departmentName: string,
    slaHours: number,
    officerName: string,
    notes?: string
  ): Incident | null {
    const incidents = this.getIncidents();
    const incident = incidents.find((i) => i.id === incidentId);
    if (!incident || !["unassigned", "received", "verification_requested", "volunteer_assigned", "verification_submitted", "department_assigned", "work_accepted", "reopened"].includes(incident.stage)
      || !departmentName.trim() || !Number.isFinite(slaHours) || slaHours <= 0) return null;

    const now = new Date().toISOString();
    const previousStatus = incident.status;
    if (incident.stage === "unassigned") this.recordStage(incident, "received", "TIẾP NHẬN PHẢN ÁNH", officerName, "officer", "Cán bộ tiếp nhận trước khi giao việc.");
    const previousStage = incident.stage;
    const deadlineAt = new Date(Date.now() + slaHours * 60 * 60 * 1000).toISOString();

    incident.assignedUnit = departmentName;
    incident.slaHours = slaHours;
    incident.deadlineAt = deadlineAt;
    incident.status = "in_progress";
    incident.statusLabel = STATUS_LABELS["in_progress"];
    incident.stage = "department_assigned";
    incident.stageLabel = STAGE_LABELS["department_assigned"];
    incident.updatedAt = now;

    incident.assignments.unshift({
      id: `asg-${incident.id}-dept-${Date.now()}`,
      incidentId: incident.id,
      assigneeType: "department",
      assigneeId: departmentName.toLowerCase().replace(/\s+/g, "-"),
      assigneeName: departmentName,
      assignedBy: officerName,
      notes: notes || `Cam kết xử lý trong ${slaHours} giờ làm việc`,
      status: "assigned",
      assignedAt: now,
      deadlineAt,
    });

    incident.auditLogs.unshift({
      id: `log-${incident.id}-dept-${Date.now()}`,
      incidentId: incident.id,
      actorName: officerName,
      actorRole: "officer",
      action: "ĐIỀU PHỐI ĐƠN VỊ THI CÔNG",
      previousStatus,
      newStatus: "in_progress",
      previousStage,
      newStage: "department_assigned",
      details: `Giao việc cho đơn vị [${departmentName}]. Thời hạn cam kết SLA: ${slaHours} giờ (Hạn chót: ${new Date(deadlineAt).toLocaleString("vi-VN")}).`,
      timestamp: now,
    });

    this.saveIncidents(incidents);
    return incident;
  }

  // Unit uploads resolution after-image & completion response
  public submitResolutionWork(
    incidentId: string,
    resolvedImageUrl: string,
    officialResponse: string,
    workerName: string
  ): Incident | null {
    const incidents = this.getIncidents();
    const incident = incidents.find((i) => i.id === incidentId);
    if (!incident || incident.status !== "in_progress" || incident.stage !== "work_accepted" || !resolvedImageUrl.trim() || !officialResponse.trim()) return null;

    const now = new Date().toISOString();
    incident.resolvedImageUrl = resolvedImageUrl;
    incident.officialResponse = officialResponse;
    incident.stage = "resolution_submitted";
    incident.stageLabel = STAGE_LABELS["resolution_submitted"];
    incident.updatedAt = now;

    incident.auditLogs.unshift({
      id: `log-${incident.id}-res-sub-${Date.now()}`,
      incidentId: incident.id,
      actorName: workerName || incident.assignedUnit || "Đơn vị thi công",
      actorRole: "officer",
      action: "NỘP HỒ SƠ NGHIỆM THU",
      previousStage: "work_accepted",
      newStage: "resolution_submitted",
      details: `Đã hoàn thành thi công tại hiện trường. Đã nạp ảnh "Sau" và phản hồi: "${officialResponse}". Chờ Cán bộ kiểm duyệt.`,
      timestamp: now,
    });

    this.saveIncidents(incidents);
    return incident;
  }

  public approvePublicIncident(incidentId: string, officerName: string): Incident | null {
    const incidents = this.getIncidents();
    const incident = incidents.find((item) => item.id === incidentId);
    if (!incident || incident.isDuplicate || incident.status !== "in_progress") return null;
    const now = new Date().toISOString();
    incident.publicReview = { verified: true, approvedAt: now };
    incident.updatedAt = now;
    incident.auditLogs.unshift({
      id: `log-${incident.id}-public-${now}`,
      incidentId,
      actorName: officerName,
      actorRole: "officer",
      action: "DUYỆT CÔNG KHAI",
      details: "Cán bộ xác nhận hiện trạng và duyệt nội dung để người dân theo dõi.",
      timestamp: now,
    });
    this.saveIncidents(incidents);
    return incident;
  }

  // Officer reviews and publishes the resolution.
  public approveAndPublishResolution(
    incidentId: string,
    officerName: string,
    approvalNotes?: string
  ): Incident | null {
    const incidents = this.getIncidents();
    const incident = incidents.find((i) => i.id === incidentId);
    if (!incident || incident.isDuplicate || !["resolution_submitted", "resolution_review"].includes(incident.stage) || !incident.officialResponse?.trim() || !incident.resolvedImageUrl) return null;

    const now = new Date().toISOString();
    const previousStage = incident.stage;
    incident.status = "resolved";
    incident.statusLabel = STATUS_LABELS["resolved"];
    incident.stage = "completed";
    incident.stageLabel = STAGE_LABELS["completed"];
    incident.resolvedAt = now;
    incident.updatedAt = now;
    incident.publicReview = { verified: true, approvedAt: now };
    const assignment = incident.assignments.find((item) => item.assigneeType === "department");
    if (assignment) assignment.status = "completed";

    if (approvalNotes) {
      incident.officialResponse = `${incident.officialResponse ? incident.officialResponse + " — " : ""}${approvalNotes}`;
    }

    incident.auditLogs.unshift({
      id: `log-${incident.id}-pub-${Date.now()}`,
      incidentId: incident.id,
      actorName: officerName,
      actorRole: "officer",
      action: "PHÊ DUYỆT & CÔNG BỐ KẾT QUẢ",
      previousStatus: "in_progress",
      newStatus: "resolved",
      previousStage,
      newStage: "completed",
      details: `Cán bộ đã thẩm tra hình ảnh đối chứng Trước/Sau đạt chuẩn quy định và chính thức công bố hoàn tất lên Cổng Thông tin Dân sự.`,
      timestamp: now,
    });

    this.saveIncidents(incidents);
    return incident;
  }

  // Citizen submits feedback or rating
  public submitIncidentFeedback(
    incidentId: string,
    feedback: {
      rating?: number;
      comment?: string;
      isReopenRequest: boolean;
      reopenReason?: string;
    }
  ): Incident | null {
    const incidents = this.getIncidents();
    const incident = incidents.find((i) => i.id === incidentId);
    if (!incident || incident.status !== "resolved" || !this.getMyReportCodes().includes(incident.code)) return null;

    const now = new Date().toISOString();
    const record: IncidentFeedback = {
      id: `fb-${incident.id}-${Date.now()}`,
      incidentId: incident.id,
      rating: feedback.rating,
      comment: feedback.comment,
      isReopenRequest: feedback.isReopenRequest,
      reopenReason: feedback.reopenReason,
      submittedAt: now,
    };

    incident.feedback = incident.feedback || [];
    incident.feedback.unshift(record);
    incident.updatedAt = now;

    if (feedback.isReopenRequest) {
      incident.auditLogs.unshift({
        id: `log-${incident.id}-reopen-${Date.now()}`,
        incidentId: incident.id,
        actorName: "Người dân khu phố",
        actorRole: "citizen",
        action: "YÊU CẦU MỞ LẠI HỒ SƠ",
        previousStatus: "resolved",
        details: `Người dân không hài lòng với kết quả xử lý và yêu cầu mở lại: "${feedback.reopenReason || "Chưa đạt yêu cầu"}".`,
        timestamp: now,
      });
    } else {
      incident.auditLogs.unshift({
        id: `log-${incident.id}-rating-${Date.now()}`,
        incidentId: incident.id,
        actorName: "Người dân khu phố",
        actorRole: "citizen",
        action: `ĐÁNH GIÁ HÀI LÒNG (${feedback.rating || 5}/5 ⭐)`,
        details: feedback.comment ? `Ý kiến phản hồi: "${feedback.comment}"` : "Đã gửi đánh giá nghiệm thu.",
        timestamp: now,
      });
    }

    this.saveIncidents(incidents);
    return incident;
  }

  // Local tracked reports for citizen
  public reviewReopenRequest(id: string, officer: string, accepted: boolean, note: string): Incident | null {
    const incidents = this.getIncidents();
    const report = incidents.find((item) => item.id === id);
    const request = report?.feedback?.find((item) => item.isReopenRequest && !item.review);
    if (!report || report.status !== "resolved" || !request || (!accepted && !note.trim())) return null;
    request.review = { accepted, note: note.trim() };
    if (accepted) {
      report.status = report.assignedUnit ? "in_progress" : "new";
      report.statusLabel = STATUS_LABELS[report.status];
      report.resolvedAt = undefined;
      report.deadlineAt = new Date(Date.now() + report.slaHours * 3600000).toISOString();
      const assignment = report.assignments.find((item) => item.assigneeType === "department");
      if (assignment) {
        assignment.status = "in_progress";
        assignment.deadlineAt = report.deadlineAt;
      }
      this.recordStage(report, report.assignedUnit ? "work_accepted" : "received", "MỞ LẠI PHẢN ÁNH", officer, "officer", note.trim());
    }
    this.saveIncidents(incidents);
    return report;
  }

  public getMyReportCodes(): string[] {
    return this.getMyReportEntries().map(({ incident }) => incident.code);
  }

  public addCodeToMyReports(code: string) {
    if (!this.isClient()) return;
    const list = this.readLocalList(MY_REPORTS_KEY);
    if (!list.includes(code)) {
      list.unshift(code);
      localStorage.setItem(MY_REPORTS_KEY, JSON.stringify(list));
    }
  }

  // Offline report queue
  public getOfflineQueue(): OfflineReportQueueItem[] {
    if (!this.isClient()) return [];
    try {
      const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  public addToOfflineQueue(item: Omit<OfflineReportQueueItem, "tempId" | "queuedAt" | "retryCount">) {
    if (!this.isClient()) return;
    const list = this.getOfflineQueue();
    const newItem: OfflineReportQueueItem = {
      ...item,
      tempId: `offline-${Date.now()}`,
      queuedAt: new Date().toISOString(),
      retryCount: 0,
    };
    list.unshift(newItem);
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(list));
    this.notify();
    return newItem;
  }

  public syncOfflineQueue(): number {
    if (!this.isClient()) return 0;
    const queue = this.getOfflineQueue();
    if (queue.length === 0) return 0;

    let synced = 0;
    for (const item of queue) {
      this.createReport({
        title: item.title,
        description: item.description,
        category: item.category,
        severity: item.severity,
        lat: item.lat,
        lng: item.lng,
        address: item.address,
        neighborhood: item.neighborhood,
        imageUrl: item.imageDataUri,
        imageSuggestion: item.imageSuggestion,
      });
      synced++;
    }

    localStorage.removeItem(OFFLINE_QUEUE_KEY);
    this.notify();
    return synced;
  }

  // Factory reset to seed for demos
  public resetToDemo() {
    if (this.isClient()) {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(SUPPORTER_STORAGE_KEY);
      localStorage.removeItem(OFFLINE_QUEUE_KEY);
      localStorage.removeItem(MY_REPORTS_KEY);
      this.cache = null;
      this.getIncidents();
      this.notify();
    }
  }
}

export const incidentStore = new IncidentStore();
