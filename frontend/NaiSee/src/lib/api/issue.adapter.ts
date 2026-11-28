import {
  STAGE_LABEL_VI,
  toUiCategory,
  toUiRole,
  toUiSeverity,
  toUiStatus,
  toUiVerificationOutcome,
} from "@/lib/api/domain.adapter";
import type { BackendCategoryCode, BackendIssueStatus } from "@/lib/api/types";
import type {
  MapIssuePointDto,
  MyIssueItemDto,
  PublicIssueDetailDto,
  PublicIssueSummaryDto,
} from "@/services/issues.service";
import type { VerificationTaskDto } from "@/services/verifications.service";
import type { Incident } from "@/types/incident";

const STATUS_LABEL_VI: Record<BackendIssueStatus, string> = {
  PENDING_REVIEW: "Chờ tiếp nhận",
  RECEIVED: "Đã tiếp nhận",
  VERIFYING: "Đang xác minh",
  IN_PROGRESS: "Đang xử lý",
  RESOLVED: "Đã xử lý",
  REJECTED: "Không tiếp nhận",
};

function isDetailDto(
  dto: PublicIssueSummaryDto | PublicIssueDetailDto,
): dto is PublicIssueDetailDto {
  return "media" in dto && "timeline" in dto;
}

/**
 * Maps a lightweight Backend MapIssuePointDto into cham-pho's `Incident` shape
 * so WebGL map clustering/markers render thousands of points without heavy payloads.
 */
export function mapMapPointToIncident(dto: MapIssuePointDto): Incident {
  const uiStatus = toUiStatus(dto.status, false, dto.stage);
  return {
    id: dto.publicId,
    code: dto.code,
    title: dto.title,
    description: "",
    category: toUiCategory(dto.categoryCode as BackendCategoryCode),
    categoryLabel: dto.categoryName,
    status: uiStatus,
    statusLabel:
      uiStatus === "reopened" ? "Đã mở lại" : STATUS_LABEL_VI[dto.status],
    stage: dto.stage,
    stageLabel: STAGE_LABEL_VI[dto.stage],
    severity: toUiSeverity(dto.priority),
    lat: dto.latitude,
    lng: dto.longitude,
    address: dto.addressText,
    neighborhood: dto.ward,
    wardPublicId: dto.wardPublicId ?? undefined,
    createdAt: dto.updatedAt,
    updatedAt: dto.updatedAt,
    confirmationsCount: dto.reportCount,
    slaHours: 48,
    deadlineAt: "",
    assignments: [],
    auditLogs: [],
  };
}

/**
 * Maps a Backend Issue DTO into cham-pho's `Incident` shape.
 */
export function mapPublicIssueToIncident(
  dto: PublicIssueSummaryDto | PublicIssueDetailDto | MyIssueItemDto,
): Incident {
  const beforeImage = isDetailDto(dto)
    ? (dto.media.find((m) => m.stage === "BEFORE")?.url ?? dto.thumbnailUrl)
    : dto.thumbnailUrl;
  const afterImage = isDetailDto(dto)
    ? dto.media.find((m) => m.stage === "AFTER")?.url
    : undefined;
  const verificationImage = isDetailDto(dto)
    ? dto.media.find((m) => m.stage === "VERIFICATION")?.url
    : undefined;
  const uiStatus = toUiStatus(dto.status, dto.needsReopenReview, dto.stage);

  return {
    id: dto.publicId,
    code: dto.code,
    title: dto.title,
    description: dto.description ?? "",
    category: toUiCategory(dto.category.code as BackendCategoryCode),
    categoryLabel: dto.category.name,
    status: uiStatus,
    statusLabel:
      uiStatus === "reopened" ? "Đã mở lại" : STATUS_LABEL_VI[dto.status],
    stage: dto.stage,
    stageLabel: STAGE_LABEL_VI[dto.stage],
    severity: toUiSeverity(dto.priority),
    lat: dto.latitude,
    lng: dto.longitude,
    address: dto.addressText,
    neighborhood: dto.ward,
    wardPublicId: dto.wardPublicId ?? undefined,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    resolvedAt: dto.resolvedAt ?? undefined,
    assignedUnit: dto.assignedUnit ?? dto.assignedDepartment?.name,
    confirmationsCount: dto.reportCount,
    isDuplicate: dto.isDuplicate,
    imageUrl: beforeImage ?? undefined,
    resolvedImageUrl: afterImage ?? undefined,
    intakeNote: isDetailDto(dto)
      ? (dto.intakeNote ?? undefined)
      : "intakeNote" in dto
        ? (dto.intakeNote ?? undefined)
        : undefined,
    officialResponse: isDetailDto(dto)
      ? (dto.resolutionNote ?? dto.rejectionReason ?? undefined)
      : undefined,
    supplement: isDetailDto(dto) && dto.supplement
      ? {
          text: dto.supplement.text,
          submittedAt: dto.supplement.submittedAt,
        }
      : undefined,
    myReportTypes: "myReportTypes" in dto ? dto.myReportTypes : undefined,
    supportEvidence:
      isDetailDto(dto) && dto.supportEvidence?.length
        ? dto.supportEvidence.map((item) => ({
            session: item.publicId,
            photo: item.photo,
            submittedAt: item.submittedAt,
            note: item.note ?? undefined,
            actorLabel: item.actorLabel,
            location:
              item.latitude !== null && item.longitude !== null
                ? {
                    lat: item.latitude,
                    lng: item.longitude,
                    address: item.address ?? undefined,
                  }
                : undefined,
          }))
        : undefined,
    publicReview: dto.publicReview.verified
      ? {
          verified: true as const,
          approvedAt: dto.publicReview.approvedAt ?? dto.updatedAt,
        }
      : undefined,
    slaHours: dto.category.slaHours,
    deadlineAt: dto.deadlineAt ?? dto.dueAt ?? "",
    assignments: [],
    auditLogs: isDetailDto(dto)
      ? dto.timeline.map((item) => ({
          id: item.publicId,
          incidentId: dto.publicId,
          actorName: item.actorLabel,
          actorRole: item.actorRole ? toUiRole(item.actorRole) : "system",
          action: item.actionType,
          previousStatus: item.fromStatus
            ? toUiStatus(item.fromStatus, false, item.previousStage ?? undefined)
            : undefined,
          newStatus: item.toStatus
            ? toUiStatus(item.toStatus, false, item.newStage ?? undefined)
            : undefined,
          previousStage: item.previousStage ?? undefined,
          newStage: item.newStage ?? undefined,
          details: item.content,
          timestamp: item.timestamp ?? item.createdAt,
        }))
      : [],
    verification:
      isDetailDto(dto) && dto.latestVerification
        ? {
            id: dto.latestVerification.publicId,
            incidentId: dto.publicId,
            volunteerId: "",
            volunteerName:
              dto.latestVerification.volunteerLabel ?? "Thanh niên tình nguyện",
            result: dto.latestVerification.outcome
              ? toUiVerificationOutcome(dto.latestVerification.outcome)
              : "still_exists",
            notes:
              dto.latestVerification.resultNote ??
              dto.latestVerification.instruction ??
              "",
            evidenceImageUrl: verificationImage ?? beforeImage ?? "",
            verifiedLat: dto.latestVerification.verifiedLatitude ?? undefined,
            verifiedLng: dto.latestVerification.verifiedLongitude ?? undefined,
            submittedAt:
              dto.latestVerification.completedAt ?? dto.updatedAt,
            status:
              dto.latestVerification.status === "COMPLETED"
                ? "approved"
                : "submitted",
          }
        : undefined,
    feedback: isDetailDto(dto)
      ? dto.feedbackSummary.items.map((item) => ({
          id: item.publicId,
          incidentId: dto.publicId,
          rating: item.rating ?? undefined,
          comment: item.comment ?? undefined,
          isReopenRequest: !item.isSatisfied,
          reopenReason: !item.isSatisfied
            ? (item.reason ?? item.comment ?? undefined)
            : undefined,
          submittedAt: item.createdAt,
          review:
            item.reviewStatus === "REOPENED"
              ? { accepted: true, note: item.reviewNote ?? undefined }
              : item.reviewStatus === "ACKNOWLEDGED"
                ? { accepted: false, note: item.reviewNote ?? undefined }
                : undefined,
        }))
      : undefined,
  };
}

/**
 * Maps a Backend VerificationTaskDto into cham-pho's `Incident` shape for Volunteer screens.
 */
export function mapVerificationTaskToIncident(
  task: VerificationTaskDto,
): Incident {
  const issue = task.issue;
  const beforeImage =
    issue.media.find((m) => m.stage === "BEFORE")?.url ?? issue.thumbnailUrl;
  const verificationImage =
    task.media.find((m) => m.stage === "VERIFICATION")?.url ??
    issue.media.find((m) => m.stage === "VERIFICATION")?.url;
  const uiStatus = toUiStatus(issue.status, false, issue.stage);

  return {
    id: issue.publicId,
    code: issue.code,
    title: issue.title,
    description: issue.description ?? "",
    category: toUiCategory(issue.category.code as BackendCategoryCode),
    categoryLabel: issue.category.name,
    status: uiStatus,
    statusLabel: STATUS_LABEL_VI[issue.status],
    stage: issue.stage,
    stageLabel: STAGE_LABEL_VI[issue.stage],
    severity: toUiSeverity(issue.priority),
    lat: issue.latitude,
    lng: issue.longitude,
    address: issue.addressText,
    neighborhood: issue.ward,
    wardPublicId: issue.wardPublicId ?? undefined,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
    assignedVolunteerId: task.volunteerPublicId ?? undefined,
    assignedVolunteerName: task.volunteerName ?? undefined,
    confirmationsCount: issue.reportCount,
    imageUrl: beforeImage ?? undefined,
    slaHours: 24,
    deadlineAt: task.dueAt ?? issue.dueAt ?? "",
    assignments: [],
    auditLogs: [],
    intakeNote: task.instruction ?? undefined,
    verification:
      task.status === "COMPLETED" && task.outcome
        ? {
            id: task.publicId,
            incidentId: issue.publicId,
            volunteerId: task.volunteerPublicId ?? "",
            volunteerName: task.volunteerName ?? "Thanh niên tình nguyện",
            result: toUiVerificationOutcome(task.outcome),
            notes: task.resultNote ?? "",
            evidenceImageUrl: verificationImage ?? beforeImage ?? "",
            verifiedLat: task.verifiedLatitude ?? undefined,
            verifiedLng: task.verifiedLongitude ?? undefined,
            submittedAt: task.completedAt ?? task.updatedAt,
            status: "approved",
          }
        : undefined,
  };
}
