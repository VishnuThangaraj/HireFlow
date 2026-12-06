import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { applicationsApi } from "../api/applications.api";
import type {
  ApplicationFilters,
  ChangeStatusPayload,
  CreateApplicationPayload,
  UpdateApplicationPayload,
} from "../types/application.types";

export const APPLICATIONS_KEYS = {
  all: ["applications"] as const,
  list: (filters: ApplicationFilters) => ["applications", "list", filters] as const,
  detail: (id: string) => ["applications", "detail", id] as const,
};

export function useApplicationsList(filters: ApplicationFilters = {}) {
  return useQuery({
    queryKey: APPLICATIONS_KEYS.list(filters),
    queryFn: () => applicationsApi.list(filters),
  });
}

export function useApplicationDetail(id?: string) {
  return useQuery({
    queryKey: APPLICATIONS_KEYS.detail(id || ""),
    queryFn: () => applicationsApi.getById(id!),
    enabled: Boolean(id),
  });
}

export function useCreateApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateApplicationPayload) =>
      applicationsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: APPLICATIONS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["resumes"] });
    },
  });
}

export function useUpdateApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateApplicationPayload;
    }) => applicationsApi.update(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(APPLICATIONS_KEYS.detail(updated.id), updated);
      queryClient.invalidateQueries({ queryKey: APPLICATIONS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["resumes"] });
    },
  });
}

export function useChangeApplicationStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: ChangeStatusPayload;
    }) => applicationsApi.changeStatus(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(APPLICATIONS_KEYS.detail(updated.id), updated);
      queryClient.invalidateQueries({ queryKey: APPLICATIONS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["resumes"] });
    },
  });
}

export function useDeleteApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => applicationsApi.remove(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: APPLICATIONS_KEYS.detail(id) });
      queryClient.invalidateQueries({ queryKey: APPLICATIONS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["resumes"] });
    },
  });
}
