import { create } from "zustand";

export type ToastVariant = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  message: string;
  description?: string;
  variant: ToastVariant;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastState {
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, "id">, durationMs?: number) => void;
  dismissToast: (id: string) => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  addToast: (toast, durationMs = 4500) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { ...toast, id }],
    }));

    if (durationMs > 0) {
      setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      }, durationMs);
    }
  },
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));

export const toast = {
  success: (
    message: string,
    options?: {
      description?: string;
      actionLabel?: string;
      onAction?: () => void;
    },
  ) =>
    useToastStore.getState().addToast({
      message,
      variant: "success",
      ...options,
    }),
  error: (message: string, description?: string) =>
    useToastStore.getState().addToast({
      message,
      description,
      variant: "error",
    }),
  info: (
    message: string,
    options?: {
      description?: string;
      actionLabel?: string;
      onAction?: () => void;
    },
  ) =>
    useToastStore.getState().addToast({
      message,
      variant: "info",
      ...options,
    }),
};
