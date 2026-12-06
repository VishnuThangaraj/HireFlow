import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { resumesApi } from "../api/resumes.api";

export const RESUMES_KEYS = {
  all: ["resumes"] as const,
  list: () => ["resumes", "list"] as const,
};

export function useResumesList() {
  return useQuery({
    queryKey: RESUMES_KEYS.list(),
    queryFn: () => resumesApi.list(),
  });
}

export function useUploadResume() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ file, name }: { file: File; name?: string }) =>
      resumesApi.upload(file, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RESUMES_KEYS.all });
    },
  });
}

export function useRenameResume() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      resumesApi.rename(id, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RESUMES_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ["applications"] });
    },
  });
}

export function useDeleteResume() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => resumesApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RESUMES_KEYS.all });
    },
  });
}
