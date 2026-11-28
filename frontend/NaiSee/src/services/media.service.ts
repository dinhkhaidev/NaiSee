import { apiClient } from "@/lib/api/client";
import type { ApiEnvelope, BackendMediaStage } from "@/lib/api/types";

export interface UploadMediaResponseDto {
  url: string;
  stage: BackendMediaStage;
}

/**
 * Headless Media service mirroring naisee_frontend/src/features/media/api.ts.
 */
export const mediaService = {
  upload(
    file: File,
    stage: BackendMediaStage = "BEFORE",
  ): Promise<ApiEnvelope<UploadMediaResponseDto>> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("stage", stage);
    return apiClient.post<UploadMediaResponseDto>("/media/upload", formData);
  },
};

