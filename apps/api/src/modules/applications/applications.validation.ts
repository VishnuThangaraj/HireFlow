import { z } from "zod";
import {
  APPLICATION_SORT_FIELDS,
  APPLICATION_STATUS_KEYS,
  WORK_TYPE_KEYS,
} from "@hireflow/shared";

const createOptionalUrlSchema = (label: string) =>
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

const optionalJobLinkSchema = createOptionalUrlSchema("Job link");
const optionalPostLinkSchema = createOptionalUrlSchema("Post link");
const optionalCoverLetterLinkSchema =
  createOptionalUrlSchema("Cover letter link");
const optionalCompanyWebsiteSchema = createOptionalUrlSchema("Company website");

const dateInputSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Please provide a valid date",
  });

const optionalResumeIdSchema = z
  .string()
  .trim()
  .refine((val) => val === "" || /^[a-f\d]{24}$/i.test(val), {
    message: "Invalid resume identifier",
  });

export const applicationIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^[a-f\d]{24}$/i, "Invalid application identifier"),
});

export const createApplicationSchema = z.object({
  company: z
    .string({ error: "Company is required" })
    .trim()
    .min(1, "Company is required")
    .max(120, "Company cannot exceed 120 characters"),
  companyWebsite: optionalCompanyWebsiteSchema.optional().default(""),
  jobTitle: z
    .string({ error: "Job title is required" })
    .trim()
    .min(1, "Job title is required")
    .max(140, "Job title cannot exceed 140 characters"),
  jobLink: optionalJobLinkSchema.optional().default(""),
  postLink: optionalPostLinkSchema.optional().default(""),
  coverLetterLink: optionalCoverLetterLinkSchema.optional().default(""),
  jobDescription: z
    .string()
    .trim()
    .max(20000, "Job description cannot exceed 20000 characters")
    .optional()
    .default(""),
  location: z
    .string({ error: "Location is required" })
    .trim()
    .min(1, "Location is required")
    .max(120, "Location cannot exceed 120 characters"),
  workType: z.enum(WORK_TYPE_KEYS, {
    error: "Work type must be remote, hybrid, or onsite",
  }),
  salary: z
    .string()
    .trim()
    .max(100, "Salary cannot exceed 100 characters")
    .optional()
    .default(""),
  source: z
    .string({ error: "Source is required" })
    .trim()
    .min(1, "Source is required")
    .max(80, "Source cannot exceed 80 characters"),
  appliedDate: dateInputSchema.optional(),
  contactPerson: z
    .string()
    .trim()
    .max(120, "Contact person cannot exceed 120 characters")
    .optional()
    .default(""),
  notes: z
    .string()
    .trim()
    .max(5000, "Notes cannot exceed 5000 characters")
    .optional()
    .default(""),
  resumeId: optionalResumeIdSchema.optional().default(""),
  status: z.enum(APPLICATION_STATUS_KEYS).optional().default("applied"),
  statusNote: z
    .string()
    .trim()
    .max(1000, "Status note cannot exceed 1000 characters")
    .optional()
    .default(""),
});

export const updateApplicationSchema = z
  .object({
    company: z
      .string()
      .trim()
      .min(1, "Company is required")
      .max(120, "Company cannot exceed 120 characters")
      .optional(),
    companyWebsite: optionalCompanyWebsiteSchema.optional(),
    jobTitle: z
      .string()
      .trim()
      .min(1, "Job title is required")
      .max(140, "Job title cannot exceed 140 characters")
      .optional(),
    jobLink: optionalJobLinkSchema.optional(),
    postLink: optionalPostLinkSchema.optional(),
    coverLetterLink: optionalCoverLetterLinkSchema.optional(),
    jobDescription: z
      .string()
      .trim()
      .max(20000, "Job description cannot exceed 20000 characters")
      .optional(),
    location: z
      .string()
      .trim()
      .min(1, "Location is required")
      .max(120, "Location cannot exceed 120 characters")
      .optional(),
    workType: z.enum(WORK_TYPE_KEYS).optional(),
    salary: z
      .string()
      .trim()
      .max(100, "Salary cannot exceed 100 characters")
      .optional(),
    source: z
      .string()
      .trim()
      .min(1, "Source is required")
      .max(80, "Source cannot exceed 80 characters")
      .optional(),
    appliedDate: dateInputSchema.optional(),
    contactPerson: z
      .string()
      .trim()
      .max(120, "Contact person cannot exceed 120 characters")
      .optional(),
    notes: z
      .string()
      .trim()
      .max(5000, "Notes cannot exceed 5000 characters")
      .optional(),
    resumeId: optionalResumeIdSchema.nullable().optional(),
    status: z.enum(APPLICATION_STATUS_KEYS).optional(),
    statusNote: z
      .string()
      .trim()
      .max(1000, "Status note cannot exceed 1000 characters")
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const changeStatusSchema = z.object({
  status: z.enum(APPLICATION_STATUS_KEYS, {
    error: "Please select a valid application status",
  }),
  note: z
    .string()
    .trim()
    .max(1000, "Status note cannot exceed 1000 characters")
    .optional()
    .default(""),
  changedAt: dateInputSchema.optional(),
});

export const listApplicationsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.string().trim().optional(),
  workType: z.enum(WORK_TYPE_KEYS).optional(),
  dateFrom: dateInputSchema.optional(),
  dateTo: dateInputSchema.optional(),
  sortBy: z.enum(APPLICATION_SORT_FIELDS).optional().default("appliedDate"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>;
export type ChangeStatusInput = z.infer<typeof changeStatusSchema>;
export type ListApplicationsQuery = z.infer<typeof listApplicationsQuerySchema>;
