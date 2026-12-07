import dotenv from "dotenv";
import { PROFILE_IMAGE_MAX_BYTES } from "@hireflow/shared";

dotenv.config();

const optional = (name: string, fallback = ""): string => {
  const value = process.env[name];
  return value && value.trim().length > 0 ? value.trim() : fallback;
};

const optionalPositiveInt = (name: string, fallback: number): number => {
  const raw = process.env[name];
  if (!raw || raw.trim().length === 0) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
};

export const normalizeOrigin = (origin: string): string =>
  origin.trim().replace(/\/+$/, "");

const parseOriginList = (raw: string | undefined): string[] => {
  if (!raw) return [];
  return raw.split(",").map(normalizeOrigin).filter(Boolean);
};

export const collectClientOrigins = (
  source: Record<string, string | undefined> = process.env,
): string[] => {
  const numberedOriginKeys = Object.keys(source)
    .filter((key) => /^CLIENT_ORIGIN_\d+$/.test(key))
    .sort();

  const collected = [
    ...parseOriginList(source.CLIENT_ORIGIN),
    ...parseOriginList(source.CLIENT_ORIGINS),
    ...numberedOriginKeys.flatMap((key) => parseOriginList(source[key])),
  ];

  const deduped = Array.from(new Set(collected));
  return deduped.length > 0 ? deduped : ["http://localhost:5173"];
};

const clientOrigins = collectClientOrigins();

const env = {
  PORT: Number(process.env.PORT) || 4000,
  NODE_ENV: optional("NODE_ENV", "development"),
  PROJECT_VERSION: optional("PROJECT_VERSION", "1.0.0"),
  CLIENT_ORIGINS: clientOrigins,
  MONGODB_URI: optional("MONGODB_URI", optional("DATABASE_URL")),
  JWT_SECRET: optional("JWT_SECRET", "hireflow-dev-only-secret-change-me"),
  JWT_EXPIRES_IN: optional("JWT_EXPIRES_IN", "7d"),
  COOKIE_NAME: optional("COOKIE_NAME", "hireflow_token"),
  CLOUDINARY_CLOUD_NAME: optional("CLOUDINARY_CLOUD_NAME"),
  CLOUDINARY_FOLDER_NAME: optional("CLOUDINARY_FOLDER_NAME", "hireflow"),
  CLOUDINARY_API_KEY: optional("CLOUDINARY_API_KEY"),
  CLOUDINARY_API_SECRET: optional("CLOUDINARY_API_SECRET"),
  PROFILE_IMAGE_MAX_BYTES: optionalPositiveInt(
    "PROFILE_IMAGE_MAX_BYTES",
    PROFILE_IMAGE_MAX_BYTES,
  ),
};

export default env;
