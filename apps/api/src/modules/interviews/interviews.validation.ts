import { z } from "zod";
import {
  APPLICATION_STATUS_KEYS,
  INTERVIEW_DEFAULT_DURATION_MINUTES,
  INTERVIEW_MODE_KEYS,
  INTERVIEW_ROUND_TYPE_KEYS,
  INTERVIEW_SCOPE_KEYS,
  SCHEDULE_EVENT_TYPE_KEYS,
  SCHEDULED_INTERVIEW_STATUS_KEYS,
} from "@hireflow/shared";

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid identifier");

const createOptionalHttpUrlSchema = (label: string) =>
  z
    .string()
    .trim()
    .max(500, `${label} cannot exceed 500 characters`)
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
      { message: `${label} must be a valid http(s) URL` },
    );

const optionalMeetingLinkSchema = createOptionalHttpUrlSchema("Meeting link");
const optionalAssessmentLinkSchema =
  createOptionalHttpUrlSchema("Assessment link");

const dateInputSchema = z
  .string({ error: "Date & time is required" })
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Please provide a valid date and time",
  });

const durationMinutesSchema = z.coerce
  .number({ error: "Duration must be a number" })
  .int("Duration must be a whole number of minutes")
  .min(5, "Duration must be at least 5 minutes")
  .max(480, "Duration cannot exceed 480 minutes");

const optionalApplicationStatusSchema = z.union([
  z.enum(APPLICATION_STATUS_KEYS),
  z.literal(""),
]);

export const interviewIdParamSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid interview identifier"),
});

export const createInterviewSchema = z.object({
  applicationId: objectIdSchema,
  eventType: z.enum(SCHEDULE_EVENT_TYPE_KEYS).optional().default("interview"),
  title: z
    .string({ error: "Title is required" })
    .trim()
    .min(1, "Title is required")
    .max(160, "Title cannot exceed 160 characters"),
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
  platform: z
    .string()
    .trim()
    .max(120, "Platform name cannot exceed 120 characters")
    .optional()
    .default(""),
  assessmentLink: optionalAssessmentLinkSchema.optional().default(""),
  notes: z
    .string()
    .trim()
    .max(5000, "Notes cannot exceed 5000 characters")
    .optional()
    .default(""),
  status: z.enum(SCHEDULED_INTERVIEW_STATUS_KEYS).optional().default("scheduled"),
  applicationStatus: optionalApplicationStatusSchema.optional(),
});

export const updateInterviewSchema = z
  .object({
    applicationId: objectIdSchema.optional(),
    eventType: z.enum(SCHEDULE_EVENT_TYPE_KEYS).optional(),
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(160, "Title cannot exceed 160 characters")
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
    platform: z
      .string()
      .trim()
      .max(120, "Platform name cannot exceed 120 characters")
      .optional(),
    assessmentLink: optionalAssessmentLinkSchema.optional(),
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
  eventType: z.enum(SCHEDULE_EVENT_TYPE_KEYS).optional(),
  status: z.string().trim().optional(),
  roundType: z.enum(INTERVIEW_ROUND_TYPE_KEYS).optional(),
  mode: z.enum(INTERVIEW_MODE_KEYS).optional(),
  applicationId: objectIdSchema.optional(),
  search: z.string().trim().max(120).optional(),
});

export type CreateInterviewInput = z.infer<typeof createInterviewSchema>;
export type UpdateInterviewInput = z.infer<typeof updateInterviewSchema>;
export type ListInterviewsQuery = z.infer<typeof listInterviewsQuerySchema>;
