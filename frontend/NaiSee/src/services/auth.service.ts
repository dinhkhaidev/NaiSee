import { apiClient, setStoredToken } from "@/lib/api/client";
import { toUiRole } from "@/lib/api/domain.adapter";
import type { ApiEnvelope, BackendRoleName } from "@/lib/api/types";
import type { UserProfile } from "@/types/incident";

export interface AuthUserDto {
  publicId: string;
  fullName: string;
  phone: string;
  role: BackendRoleName;
  departmentId: number | null;
  ward: string;
  largeTextMode: boolean;
  isActive: boolean;
}

export interface AuthResponseDto {
  accessToken: string;
  user: AuthUserDto;
}

export interface RegisterInput {
  fullName?: string;
  phone: string;
  ward?: string;
}

export interface RoleDto {
  publicId: string;
  name: BackendRoleName;
  description: string | null;
}

export interface StaffCheckDto {
  allowed: boolean;
  role: BackendRoleName;
}

const DEFAULT_UNIT_BY_ROLE: Record<BackendRoleName, string> = {
  CITIZEN: "Công dân cư ngụ",
  VOLUNTEER: "Chi đoàn Thanh niên Phường Trấn Biên",
  STAFF: "UBND Phường Trấn Biên",
  ADMIN: "Lãnh đạo UBND Phường Trấn Biên",
};

export function mapAuthUserToProfile(dto: AuthUserDto): UserProfile {
  return {
    id: dto.publicId,
    name: dto.fullName,
    phone: dto.phone,
    role: toUiRole(dto.role),
    neighborhood: dto.ward,
    unit: DEFAULT_UNIT_BY_ROLE[dto.role],
  };
}

/**
 * Headless Auth & RBAC service mirroring naisee_frontend/src/features/auth/api.ts.
 */
export const authService = {
  async login(phone: string): Promise<ApiEnvelope<AuthResponseDto>> {
    const res = await apiClient.post<AuthResponseDto>("/auth/login", {
      phone,
    });
    if (res.success) {
      setStoredToken(res.data.accessToken);
    }
    return res;
  },

  async register(input: RegisterInput): Promise<ApiEnvelope<AuthResponseDto>> {
    const res = await apiClient.post<AuthResponseDto>("/auth/register", input);
    if (res.success) {
      setStoredToken(res.data.accessToken);
    }
    return res;
  },

  me(): Promise<ApiEnvelope<AuthUserDto>> {
    return apiClient.get<AuthUserDto>("/auth/me");
  },

  updatePreferences(largeTextMode: boolean): Promise<ApiEnvelope<AuthUserDto>> {
    return apiClient.patch<AuthUserDto>("/auth/me/preferences", {
      largeTextMode,
    });
  },

  getRoles(): Promise<ApiEnvelope<RoleDto[]>> {
    return apiClient.get<RoleDto[]>("/roles");
  },

  staffCheck(): Promise<ApiEnvelope<StaffCheckDto>> {
    return apiClient.get<StaffCheckDto>("/auth/staff-check");
  },

  logout(): void {
    setStoredToken(null);
  },
};

