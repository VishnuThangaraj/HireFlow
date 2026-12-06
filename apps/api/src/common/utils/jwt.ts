import jwt, { type SignOptions } from "jsonwebtoken";
import type { UserRole } from "@hireflow/shared";
import env from "../../config/env.js";
import AppError from "../errors/AppError.js";

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
}

function getJwtSecret(): string {
  if (!env.JWT_SECRET) {
    throw new AppError("JWT_SECRET is not configured on the server", 500);
  }
  return env.JWT_SECRET;
}

export function signAuthToken(payload: JwtPayload): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  };
  return jwt.sign(payload, getJwtSecret(), options);
}

export function verifyAuthToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, getJwtSecret());
  if (typeof decoded !== "object" || decoded === null || !decoded.sub) {
    throw new AppError("Invalid authentication token", 401);
  }
  return decoded as JwtPayload;
}
