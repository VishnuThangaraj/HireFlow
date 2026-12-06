import { create } from "zustand";
import { setStoredToken } from "@/common/service/api";
import type { AuthUser } from "../types/auth.types";

interface AuthStoreState {
  user: AuthUser | null;
  token: string | null;
  isInitialized: boolean;
  setSession: (user: AuthUser, token?: string | null) => void;
  setInitialized: (initialized: boolean) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthStoreState>((set) => ({
  user: null,
  token: null,
  isInitialized: false,
  setSession: (user, token) => {
    if (token !== undefined) {
      setStoredToken(token);
    }
    set((state) => ({
      user,
      token: token !== undefined ? token : state.token,
      isInitialized: true,
    }));
  },
  setInitialized: (isInitialized) => set({ isInitialized }),
  clearSession: () => {
    setStoredToken(null);
    set({ user: null, token: null, isInitialized: true });
  },
}));
