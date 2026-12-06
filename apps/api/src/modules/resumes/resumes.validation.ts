import { z } from "zod";

export const resumeIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^[a-f\d]{24}$/i, "Invalid resume identifier"),
});

export const uploadResumeBodySchema = z.object({
  name: z
    .string()
    .trim()
    .max(160, "Resume name cannot exceed 160 characters")
    .optional(),
});

export const renameResumeSchema = z.object({
  name: z
    .string({ error: "Resume name is required" })
    .trim()
    .min(1, "Resume name cannot be empty")
    .max(160, "Resume name cannot exceed 160 characters"),
});

export type UploadResumeBody = z.infer<typeof uploadResumeBodySchema>;
export type RenameResumeInput = z.infer<typeof renameResumeSchema>;
