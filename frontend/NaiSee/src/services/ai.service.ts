import { apiClient } from "@/lib/api/client";
import type {
  ApiEnvelope,
  BackendCategoryCode,
  BackendPriority,
} from "@/lib/api/types";

export interface ClassifyImageResultDto {
  categoryPublicId: string;
  categoryCode: BackendCategoryCode | string;
  categoryName: string;
  confidence: number;
  suggestedTitle: string;
  suggestedPriority: BackendPriority;
  isMocked: boolean;
}

/**
 * Headless AI classification service mirroring naisee_frontend/src/features/ai/api.ts.
 */
export const aiService = {
  classifyImage(
    imageUrl: string,
    hint?: string,
  ): Promise<ApiEnvelope<ClassifyImageResultDto>> {
    return apiClient.post<ClassifyImageResultDto>("/ai/classify-image", {
      imageUrl,
      ...(hint ? { hint } : {}),
    });
  },
};

