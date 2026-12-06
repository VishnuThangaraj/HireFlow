import type { NextFunction, Request, Response } from "express";
import env from "../config/env.js";
import AppError from "../common/errors/AppError.js";
import { verifyAuthToken } from "../common/utils/jwt.js";
import { User } from "../modules/auth/user.model.js";

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.[env.COOKIE_NAME];
  if (typeof cookieToken === "string" && cookieToken.length > 0) {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer.length > 0) return bearer;
  }

  return null;
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new AppError("Authentication required", 401));
    }

    const payload = verifyAuthToken(token);
    const user = await User.findById(payload.sub)
      .select("_id name email role")
      .lean();

    if (!user) {
      return next(
        new AppError("Authentication session is no longer valid", 401),
      );
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }
    return next(
      new AppError("Invalid or expired authentication session", 401),
    );
  }
}
