import axios, { type AxiosInstance } from "axios";

const rawServerUrl = import.meta.env.VITE_SERVER_URL?.trim().replace(/\/+$/, "");
const SERVER_URL =
  rawServerUrl || (import.meta.env.DEV ? "http://localhost:4000" : "");

export const API_BASE_URL = SERVER_URL
  ? SERVER_URL.endsWith("/api")
    ? SERVER_URL
    : `${SERVER_URL}/api`
  : "/api";

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Array<{ field?: string; message: string }>;
}

const TOKEN_STORAGE_KEY = "hireflow-token";

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  if (config.data instanceof FormData && config.headers) {
    config.headers.delete("Content-Type");
  }
  const token = getStoredToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (axios.isAxiosError<ApiEnvelope<unknown>>(error)) {
    const data = error.response?.data;
    if (data?.message) return data.message;
    if (data?.errors?.[0]?.message) return data.errors[0].message;
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export const getApiErrorMessage = extractApiErrorMessage;

export default api;
