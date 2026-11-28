export type UserRole = "citizen" | "volunteer" | "officer" | "admin";

export const INCIDENT_CATEGORIES = ["waste", "streetlight", "flooding", "road", "other"] as const;

export type IncidentCategory = (typeof INCIDENT_CATEGORIES)[number];

export interface IncidentImageSuggestion {
  category: IncidentCategory;
  model: string;
}

export type IncidentStatus = "new" | "verifying" | "in_progress" | "resolved" | "reopened";

export type WorkflowStage =
  | "unassigned"
  | "received"
  | "needs_information"
  | "not_accepted"
  | "verification_requested"
  | "volunteer_assigned"
  | "verification_submitted"
  | "department_assigned"
  | "work_accepted"
  | "resolution_submitted"
  | "resolution_review"
  | "completed"
  | "reopened";

export type IncidentSeverity = "low" | "medium" | "high" | "critical";

export type VerificationResult =
  | "still_exists"
  | "already_resolved"
  | "not_found_or_unclear";

export interface VerificationEvidence {
  id: string;
  incidentId: string;
  volunteerId: string;
  volunteerName: string;
  volunteerPhone?: string;
  result: VerificationResult;
  notes: string;
  evidenceImageUrl: string;
  verifiedLat?: number;
  verifiedLng?: number;
  submittedAt: string;
  status: "submitted" | "approved" | "rejected";
}

export interface AssignmentRecord {
  id: string;
  incidentId: string;
  assigneeType: "volunteer" | "department";
  assigneeId: string;
  assigneeName: string;
  assignedBy: string;
  notes?: string;
  status: "assigned" | "accepted" | "in_progress" | "completed";
  assignedAt: string;
  deadlineAt?: string;
}

export interface AuditLogItem {
  id: string;
  incidentId: string;
  actorName: string;
  actorRole: UserRole | "system";
  action: string;
  previousStatus?: IncidentStatus;
  newStatus?: IncidentStatus;
  previousStage?: WorkflowStage;
  newStage?: WorkflowStage;
  details: string;
  timestamp: string;
}

export interface IncidentFeedback {
  id: string;
  incidentId: string;
  rating?: number; // 1 to 5
  comment?: string;
  isReopenRequest: boolean;
  reopenReason?: string;
  submittedAt: string;
  review?: { accepted: boolean; note?: string };
}

export interface IssueEvidence {
  session: string;
  photo: string;
  submittedAt: string;
  note?: string;
  actorLabel?: string;
  location?: { lat: number; lng: number; address?: string };
}

export interface Incident {
  id: string;
  code: string;
  title: string;
  description: string;
  category: IncidentCategory;
  categoryLabel: string;
  imageSuggestion?: IncidentImageSuggestion;
  status: IncidentStatus;
  statusLabel: string;
  stage: WorkflowStage;
  stageLabel: string;
  severity: IncidentSeverity;
  lat: number;
  lng: number;
  address: string;
  localityId?: string;
  neighborhood: string; // Phường/Xã hoặc Khu phố
  wardPublicId?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  assignedUnit?: string;
  assignedVolunteerId?: string;
  assignedVolunteerName?: string;
  confirmationsCount: number;
  isDuplicate?: boolean;
  duplicateOfId?: string;
  imageUrl?: string;
  resolvedImageUrl?: string;
  officialResponse?: string;
  slaHours: number;
  deadlineAt: string;
  verification?: VerificationEvidence;
  publicReview?: { verified: true; approvedAt: string };
  assignments: AssignmentRecord[];
  auditLogs: AuditLogItem[];
  feedback?: IncidentFeedback[];
  intakeNote?: string;
  supplement?: { text: string; submittedAt: string };
  reporterSession?: string;
  reporterPhone?: string;
  myReportTypes?: ("INITIAL" | "ME_TOO" | "MERGED")[];
  supportParticipants?: { session: string; joinedAt?: string }[];
  supportEvidence?: IssueEvidence[];
}

export interface UserProfile {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  neighborhood?: string;
  unit?: string;
  verifiedCredits?: number;
  avatar?: string;
}

export interface OfflineReportQueueItem {
  tempId: string;
  title: string;
  description: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  lat: number;
  lng: number;
  address: string;
  neighborhood: string;
  imageDataUri: string;
  imageSuggestion?: IncidentImageSuggestion;
  queuedAt: string;
  retryCount: number;
}
