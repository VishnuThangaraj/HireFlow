import type { UserRole } from "@hireflow/shared";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  profileImageUrl: string | null;
  autoGhostingEnabled: boolean;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Array<{ field?: string; message: string }>;
}

export interface AuthSessionPayload {
  user: AuthUser;
  token: string;
}

export type AuthPayload = AuthSessionPayload;

export interface LoginCredentials {
  email: string;
  password: string;
}

export type LoginPayload = LoginCredentials;

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  name?: string;
  email?: string;
  autoGhostingEnabled?: boolean;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}
