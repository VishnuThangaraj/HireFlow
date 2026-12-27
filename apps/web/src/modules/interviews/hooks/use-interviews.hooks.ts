import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { interviewsApi } from "../api/interviews.api";
import type {
  CreateInterviewPayload,
  InterviewFilters,
  UpdateInterviewPayload,
} from "../types/interview.types";

export const INTERVIEWS_KEYS = {
  all: ["interviews"] as const,
  list: (filters: InterviewFilters) => ["interviews", "list", filters] as const,
  detail: (id: string) => ["interviews", "detail", id] as const,
};

export function useInterviewsList(filters: InterviewFilters = {}) {
  return useQuery({
    queryKey: INTERVIEWS_KEYS.list(filters),
    queryFn: () => interviewsApi.list(filters),
  });
}

export function useCreateInterview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateInterviewPayload) =>
      interviewsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INTERVIEWS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateInterview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateInterviewPayload;
    }) => interviewsApi.update(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(INTERVIEWS_KEYS.detail(updated.id), updated);
      queryClient.invalidateQueries({ queryKey: INTERVIEWS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeleteInterview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => interviewsApi.remove(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: INTERVIEWS_KEYS.detail(id) });
      queryClient.invalidateQueries({ queryKey: INTERVIEWS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
