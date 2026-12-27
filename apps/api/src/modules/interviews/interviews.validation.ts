import { z } from "zod";
import {
  INTERVIEW_DEFAULT_DURATION_MINUTES,
  INTERVIEW_MODE_KEYS,
  INTERVIEW_ROUND_TYPE_KEYS,
  INTERVIEW_SCOPE_KEYS,
  SCHEDULED_INTERVIEW_STATUS_KEYS,
} from "@hireflow/shared";

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid identifier");

const optionalMeetingLinkSchema = z
  .string()
  .trim()
  .max(500, "Meeting link cannot exceed 500 characters")
  .refine(
    (value) => {
      if (!value) return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Meeting link must be a valid http(s) URL" },
  );

const dateInputSchema = z
  .string({ error: "Interview date & time is required" })
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Please provide a valid date and time",
  });

const durationMinutesSchema = z.coerce
  .number({ error: "Duration must be a number" })
  .int("Duration must be a whole number of minutes")
  .min(5, "Duration must be at least 5 minutes")
  .max(480, "Duration cannot exceed 480 minutes");

export const interviewIdParamSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid interview identifier"),
});

export const createInterviewSchema = z.object({
  applicationId: objectIdSchema,
  title: z
    .string({ error: "Interview title is required" })
    .trim()
    .min(1, "Interview title is required")
    .max(160, "Interview title cannot exceed 160 characters"),
  roundType: z.enum(INTERVIEW_ROUND_TYPE_KEYS).optional().default("technical"),
  scheduledAt: dateInputSchema,
  durationMinutes: durationMinutesSchema
    .optional()
    .default(INTERVIEW_DEFAULT_DURATION_MINUTES),
  mode: z.enum(INTERVIEW_MODE_KEYS).optional().default("video"),
  meetingLink: optionalMeetingLinkSchema.optional().default(""),
  location: z
    .string()
    .trim()
    .max(200, "Location cannot exceed 200 characters")
    .optional()
    .default(""),
  interviewer: z
    .string()
    .trim()
    .max(160, "Interviewer name cannot exceed 160 characters")
    .optional()
    .default(""),
  notes: z
    .string()
    .trim()
    .max(5000, "Notes cannot exceed 5000 characters")
    .optional()
    .default(""),
  status: z.enum(SCHEDULED_INTERVIEW_STATUS_KEYS).optional().default("scheduled"),
});

export const updateInterviewSchema = z
  .object({
    applicationId: objectIdSchema.optional(),
    title: z
      .string()
      .trim()
      .min(1, "Interview title is required")
      .max(160, "Interview title cannot exceed 160 characters")
      .optional(),
    roundType: z.enum(INTERVIEW_ROUND_TYPE_KEYS).optional(),
    scheduledAt: dateInputSchema.optional(),
    durationMinutes: durationMinutesSchema.optional(),
    mode: z.enum(INTERVIEW_MODE_KEYS).optional(),
    meetingLink: optionalMeetingLinkSchema.optional(),
    location: z
      .string()
      .trim()
      .max(200, "Location cannot exceed 200 characters")
      .optional(),
    interviewer: z
      .string()
      .trim()
      .max(160, "Interviewer name cannot exceed 160 characters")
      .optional(),
    notes: z
      .string()
      .trim()
      .max(5000, "Notes cannot exceed 5000 characters")
      .optional(),
    status: z.enum(SCHEDULED_INTERVIEW_STATUS_KEYS).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const listInterviewsQuerySchema = z.object({
  scope: z.enum(INTERVIEW_SCOPE_KEYS).optional().default("all"),
  status: z.string().trim().optional(),
  roundType: z.enum(INTERVIEW_ROUND_TYPE_KEYS).optional(),
  mode: z.enum(INTERVIEW_MODE_KEYS).optional(),
  applicationId: objectIdSchema.optional(),
  search: z.string().trim().max(120).optional(),
});

export type CreateInterviewInput = z.infer<typeof createInterviewSchema>;
export type UpdateInterviewInput = z.infer<typeof updateInterviewSchema>;
export type ListInterviewsQuery = z.infer<typeof listInterviewsQuerySchema>;
