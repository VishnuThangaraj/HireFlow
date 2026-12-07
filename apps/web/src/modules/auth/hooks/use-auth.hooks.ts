import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authApi } from "../api/auth.api";
import { useAuthStore } from "../store/auth.store";
import type {
  ChangePasswordPayload,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
} from "../types/auth.types";

export const AUTH_ME_QUERY_KEY = ["auth", "me"] as const;

export function useAuthSession() {
  const { user, isInitialized, setSession, clearSession } = useAuthStore();

  const meQuery = useQuery({
    queryKey: AUTH_ME_QUERY_KEY,
    queryFn: authApi.me,
    enabled: !isInitialized,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (meQuery.isSuccess && meQuery.data) {
      setSession(meQuery.data);
    } else if (meQuery.isError) {
      clearSession();
    }
  }, [meQuery.isSuccess, meQuery.isError, meQuery.data, setSession, clearSession]);

  return {
    user,
    isAuthenticated: Boolean(user),
    isLoading: !isInitialized && meQuery.isPending,
    refetchUser: meQuery.refetch,
  };
}

export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  return {
    user,
    isAuthenticated: Boolean(user),
    isInitialized,
  };
}

export function useAuthBootstrap() {
  return useAuthSession();
}

export function useLogin() {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: (payload: LoginPayload) => authApi.login(payload),
    onSuccess: (data) => {
      queryClient.clear();
      setSession(data.user, data.token);
      queryClient.setQueryData(AUTH_ME_QUERY_KEY, data.user);
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: (payload: RegisterPayload) => authApi.register(payload),
    onSuccess: (data) => {
      queryClient.clear();
      setSession(data.user, data.token);
      queryClient.setQueryData(AUTH_ME_QUERY_KEY, data.user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const clearSession = useAuthStore((s) => s.clearSession);

  return useMutation({
    mutationFn: () => authApi.logout(),
    onMutate: () => {
      void queryClient.cancelQueries();
      clearSession();
      queryClient.clear();
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) =>
      authApi.updateProfile(payload),
    onSuccess: (data) => {
      setSession(data.user, data.token);
      queryClient.setQueryData(AUTH_ME_QUERY_KEY, data.user);
    },
  });
}

export function useUpdateProfileImage() {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: (file: File) => authApi.updateProfileImage(file),
    onSuccess: (data) => {
      setSession(data.user);
      queryClient.setQueryData(AUTH_ME_QUERY_KEY, data.user);
    },
  });
}

export function useDeleteProfileImage() {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: () => authApi.deleteProfileImage(),
    onSuccess: (data) => {
      setSession(data.user);
      queryClient.setQueryData(AUTH_ME_QUERY_KEY, data.user);
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (payload: ChangePasswordPayload) =>
      authApi.changePassword(payload),
  });
}
