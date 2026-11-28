import type {
  BackendCategoryCode,
  BackendIssueStatus,
  BackendPriority,
  BackendRoleName,
  BackendVerificationOutcome,
  BackendWorkflowStage,
} from "@/lib/api/types";
import type {
  IncidentCategory,
  IncidentSeverity,
  IncidentStatus,
  UserRole,
  WorkflowStage,
} from "@/types/incident";

export type UiVerificationOutcome =
  | "still_exists"
  | "already_resolved"
  | "not_found_or_unclear";

export const STAGE_LABEL_VI: Record<WorkflowStage, string> = {
  unassigned: "Chờ tiếp nhận",
  received: "Đã tiếp nhận",
  needs_information: "Cần bổ sung thông tin",
  not_accepted: "Không tiếp nhận",
  verification_requested: "Đang xác minh",
  volunteer_assigned: "Đang xác minh",
  verification_submitted: "Đang xác minh",
  department_assigned: "Đã phân công",
  work_accepted: "Đang xử lý",
  resolution_submitted: "Chờ duyệt kết quả",
  resolution_review: "Chờ duyệt kết quả",
  completed: "Đã xử lý",
  reopened: "Đang xử lý",
};

const ROLE_BE_TO_UI: Record<BackendRoleName, UserRole> = {
  CITIZEN: "citizen",
  VOLUNTEER: "volunteer",
  STAFF: "officer",
  ADMIN: "admin",
};

const ROLE_UI_TO_BE: Record<UserRole, BackendRoleName> = {
  citizen: "CITIZEN",
  volunteer: "VOLUNTEER",
  officer: "STAFF",
  admin: "ADMIN",
};

const CATEGORY_BE_TO_UI: Record<BackendCategoryCode, IncidentCategory> = {
  WASTE: "waste",
  STREET_LIGHT: "streetlight",
  FLOODING: "flooding",
  ROAD_SURFACE: "road",
  OTHER: "other",
};

const CATEGORY_UI_TO_BE: Record<IncidentCategory, BackendCategoryCode> = {
  waste: "WASTE",
  streetlight: "STREET_LIGHT",
  flooding: "FLOODING",
  road: "ROAD_SURFACE",
  other: "OTHER",
};

const PRIORITY_BE_TO_UI: Record<BackendPriority, IncidentSeverity> = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  CRITICAL: "critical",
};

const PRIORITY_UI_TO_BE: Record<IncidentSeverity, BackendPriority> = {
  low: "LOW",
  medium: "MEDIUM",
  high: "HIGH",
  critical: "CRITICAL",
};

const OUTCOME_BE_TO_UI: Record<
  BackendVerificationOutcome,
  UiVerificationOutcome
> = {
  STILL_EXISTS: "still_exists",
  ALREADY_RESOLVED: "already_resolved",
  NOT_FOUND_OR_UNCLEAR: "not_found_or_unclear",
};

const OUTCOME_UI_TO_BE: Record<
  UiVerificationOutcome,
  BackendVerificationOutcome
> = {
  still_exists: "STILL_EXISTS",
  already_resolved: "ALREADY_RESOLVED",
  not_found_or_unclear: "NOT_FOUND_OR_UNCLEAR",
};

export function toUiRole(role: BackendRoleName): UserRole {
  return ROLE_BE_TO_UI[role];
}

export function toBackendRole(role: UserRole): BackendRoleName {
  return ROLE_UI_TO_BE[role];
}

export function toUiCategory(code: BackendCategoryCode): IncidentCategory {
  return CATEGORY_BE_TO_UI[code];
}

export function toBackendCategory(
  category: IncidentCategory,
): BackendCategoryCode {
  return CATEGORY_UI_TO_BE[category];
}

export function toUiStatus(
  status: BackendIssueStatus,
  needsReopenReview = false,
  stage?: BackendWorkflowStage,
): IncidentStatus {
  if (stage === "reopened" || (needsReopenReview && status === "RESOLVED")) {
    return "reopened";
  }
  if (stage === "not_accepted" || status === "REJECTED") {
    return "new";
  }
  switch (status) {
    case "PENDING_REVIEW":
    case "RECEIVED":
      return "new";
    case "VERIFYING":
      return "verifying";
    case "IN_PROGRESS":
      return "in_progress";
    case "RESOLVED":
      return "resolved";
  }
}

export function toUiSeverity(priority: BackendPriority): IncidentSeverity {
  return PRIORITY_BE_TO_UI[priority];
}

export function toBackendPriority(severity: IncidentSeverity): BackendPriority {
  return PRIORITY_UI_TO_BE[severity];
}

export function toUiVerificationOutcome(
  outcome: BackendVerificationOutcome,
): UiVerificationOutcome {
  return OUTCOME_BE_TO_UI[outcome];
}

export function toBackendVerificationOutcome(
  outcome: UiVerificationOutcome,
): BackendVerificationOutcome {
  return OUTCOME_UI_TO_BE[outcome];
}

