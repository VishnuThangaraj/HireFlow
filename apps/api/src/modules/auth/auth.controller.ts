import type { Request, Response } from "express";
import env from "../../config/env.js";
import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendResponse } from "../../common/utils/response.js";
import {
  changeUserPassword,
  deleteUserProfileImage,
  getCurrentUser,
  loginUser,
  registerUser,
  updateUserProfile,
  updateUserProfileImage,
} from "./auth.service.js";
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from "./auth.validation.js";

const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function setAuthCookie(res: Response, token: string): void {
  res.cookie(env.COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE_MS,
  });
}

function clearAuthCookie(res: Response): void {
  res.clearCookie(env.COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
  });
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as RegisterInput;
  const result = await registerUser(input);
  setAuthCookie(res, result.token);
  return sendResponse(res, 201, "Account created successfully", result);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as LoginInput;
  const result = await loginUser(input);
  setAuthCookie(res, result.token);
  return sendResponse(res, 200, "Signed in successfully", result);
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  clearAuthCookie(res);
  return sendResponse(res, 200, "Signed out successfully");
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = await getCurrentUser(req.user!.id);
  return sendResponse(res, 200, "Authenticated user", { user });
});

export const updateProfile = asyncHandler(
  async (req: Request, res: Response) => {
    const input = req.body as UpdateProfileInput;
    const result = await updateUserProfile(req.user!.id, input);
    setAuthCookie(res, result.token);
    return sendResponse(res, 200, "Profile updated successfully", result);
  },
);

export const changePassword = asyncHandler(
  async (req: Request, res: Response) => {
    const input = req.body as ChangePasswordInput;
    await changeUserPassword(req.user!.id, input);
    return sendResponse(res, 200, "Password updated successfully");
  },
);

export const updateProfileImage = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await updateUserProfileImage(req.user!.id, req.file);
    return sendResponse(res, 200, "Profile image updated successfully", result);
  },
);

export const removeProfileImage = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await deleteUserProfileImage(req.user!.id);
    return sendResponse(res, 200, "Profile image removed successfully", result);
  },
);
