import { apiClient } from "@/lib/api/client";
import type { ApiEnvelope } from "@/lib/api/types";

export interface BackendHealthDto {
  status: string;
  database: string;
}

export const healthApi = {
  check(): Promise<ApiEnvelope<BackendHealthDto>> {
    return apiClient.get<BackendHealthDto>("/health");
  },
};

