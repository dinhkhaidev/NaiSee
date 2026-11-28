import { apiClient } from "@/lib/api/client";
import type {
  ApiEnvelope,
  BackendFeedbackReviewStatus,
} from "@/lib/api/types";
import type { PublicIssueDetailDto } from "@/services/issues.service";
import type { StaffIssueDetailDto } from "@/services/staff.service";

export interface CreateFeedbackInput {
  isSatisfied: boolean;
  rating?: number;
  reason?: string;
  comment?: string;
}

export interface ReviewFeedbackInput {
  reviewStatus: Extract<
    BackendFeedbackReviewStatus,
    "ACKNOWLEDGED" | "REOPENED"
  >;
  reviewNote?: string;
  reassignToDepartment?: boolean;
  dueAt?: string;
  slaHours?: number;
}

/**
 * Headless Feedback & Reopen service mirroring naisee_frontend/src/features/feedback/api.ts.
 */
export const feedbackService = {
  submit(
    issuePublicIdOrCode: string,
    input: CreateFeedbackInput,
  ): Promise<ApiEnvelope<PublicIssueDetailDto>> {
    return apiClient.post<PublicIssueDetailDto>(
      `/issues/${encodeURIComponent(issuePublicIdOrCode)}/feedback`,
      input,
    );
  },

  review(
    feedbackOrIssueId: string,
    input: ReviewFeedbackInput,
  ): Promise<ApiEnvelope<StaffIssueDetailDto>> {
    return apiClient.patch<StaffIssueDetailDto>(
      `/staff/feedbacks/${encodeURIComponent(feedbackOrIssueId)}/review`,
      input,
    );
  },
};

