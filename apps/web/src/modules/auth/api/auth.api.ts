import api from "@/common/service/api";
import type {
  ApiResponse,
  AuthPayload,
  AuthUser,
  LoginPayload,
  RegisterPayload,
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
};
