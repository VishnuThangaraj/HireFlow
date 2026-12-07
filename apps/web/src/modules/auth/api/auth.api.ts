import api from "@/common/service/api";
import type {
  ApiResponse,
  AuthPayload,
  AuthUser,
  ChangePasswordPayload,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
} from "../types/auth.types";

export const authApi = {
  async register(payload: RegisterPayload): Promise<AuthPayload> {
    const res = await api.post<ApiResponse<AuthPayload>>(
      "/auth/register",
      payload,
    );
    return res.data.data!;
  },

  async login(payload: LoginPayload): Promise<AuthPayload> {
    const res = await api.post<ApiResponse<AuthPayload>>("/auth/login", payload);
    return res.data.data!;
  },

  async logout(): Promise<void> {
    await api.post<ApiResponse<null>>("/auth/logout");
  },

  async me(): Promise<AuthUser> {
    const res = await api.get<ApiResponse<{ user: AuthUser }>>("/auth/me");
    return res.data.data!.user;
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<AuthPayload> {
    const res = await api.patch<ApiResponse<AuthPayload>>("/auth/me", payload);
    return res.data.data!;
  },

  async updateProfileImage(file: File): Promise<{ user: AuthUser }> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await api.patch<ApiResponse<{ user: AuthUser }>>(
      "/auth/me/profile-image",
      formData,
    );
    return res.data.data!;
  },

  async deleteProfileImage(): Promise<{ user: AuthUser }> {
    const res = await api.delete<ApiResponse<{ user: AuthUser }>>(
      "/auth/me/profile-image",
    );
    return res.data.data!;
  },

  async changePassword(payload: ChangePasswordPayload): Promise<void> {
    await api.patch<ApiResponse<null>>("/auth/me/password", payload);
  },
};
