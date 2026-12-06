import api from "@/common/service/api";
import type { ApiResponse } from "@/modules/auth/types/auth.types";
import type { ResumeItem } from "../types/resume.types";

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function buildResumeDownloadFilename(
  name: string,
  format?: string,
): string {
  const trimmed = name.trim() || "resume";
  if (!format) return trimmed;
  const suffix = `.${format.toLowerCase()}`;
  return trimmed.toLowerCase().endsWith(suffix)
    ? trimmed
    : `${trimmed}${suffix}`;
}

export const resumesApi = {
  async list(): Promise<ResumeItem[]> {
    const res = await api.get<ApiResponse<{ resumes: ResumeItem[] }>>("/resumes");
    return res.data.data?.resumes ?? [];
  },

  async upload(file: File, name?: string): Promise<ResumeItem> {
    const formData = new FormData();
    formData.append("file", file);
    if (name?.trim()) {
      formData.append("name", name.trim());
    }
    const res = await api.post<ApiResponse<{ resume: ResumeItem }>>(
      "/resumes",
      formData,
    );
    return res.data.data!.resume;
  },

  async rename(id: string, name: string): Promise<ResumeItem> {
    const res = await api.patch<ApiResponse<{ resume: ResumeItem }>>(
      `/resumes/${id}`,
      { name },
    );
    return res.data.data!.resume;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/resumes/${id}`);
  },

  async fetchFileBlob(id: string, download = false): Promise<Blob> {
    const res = await api.get<Blob>(`/resumes/${id}/file`, {
      params: download ? { download: "1" } : undefined,
      responseType: "blob",
    });
    return res.data;
  },

  async openPreview(
    resume: Pick<ResumeItem, "id" | "name" | "format" | "mimeType" | "fileUrl">,
  ): Promise<void> {
    const previewWin = window.open("", "_blank");
    if (previewWin) {
      previewWin.opener = null;
    }

    try {
      const blob = await resumesApi.fetchFileBlob(resume.id, false);
      const url = URL.createObjectURL(blob);
      if (previewWin && !previewWin.closed) {
        previewWin.location.replace(url);
      } else {
        window.open(url, "_blank", "noopener,noreferrer");
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      if (previewWin && !previewWin.closed) {
        previewWin.close();
      }
      throw error;
    }
  },

  async download(
    resume: Pick<ResumeItem, "id" | "name" | "format">,
  ): Promise<void> {
    const blob = await resumesApi.fetchFileBlob(resume.id, true);
    triggerBlobDownload(
      blob,
      buildResumeDownloadFilename(resume.name, resume.format),
    );
  },
};
