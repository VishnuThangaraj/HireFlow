import mongoose, { type FilterQuery } from "mongoose";
import {
  APPLICATION_STATUS_MAP,
  isValidApplicationStatus,
  type ApplicationStatus,
  type WorkType,
} from "@hireflow/shared";
import AppError from "../../common/errors/AppError.js";
import { Interview } from "../interviews/interview.model.js";
import { Resume, type IResume } from "../resumes/resume.model.js";
import {
  Application,
  type IApplication,
  type IStatusHistoryEntry,
} from "./application.model.js";
import type {
  ChangeStatusInput,
  CreateApplicationInput,
  ListApplicationsQuery,
  UpdateApplicationInput,
} from "./applications.validation.js";

export interface StatusHistoryDto {
  id: string;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  note: string;
  changedAt: string;
}

export interface ApplicationResumeSummary {
  id: string;
  name: string;
  originalFilename: string;
  format: string;
  mimeType: string;
  bytes: number;
  fileUrl: string;
}

export interface ApplicationDto {
  id: string;
  userId: string;
  company: string;
  companyWebsite: string;
  jobTitle: string;
  jobLink: string;
  postLink: string;
  coverLetterLink: string;
  jobDescription: string;
  location: string;
  workType: WorkType;
  salary: string;
  source: string;
  appliedDate: string;
  contactPerson: string;
  notes: string;
  resumeId: string | null;
  resume: ApplicationResumeSummary | null;
  status: ApplicationStatus;
  statusHistory: StatusHistoryDto[];
  createdAt: string;
  updatedAt: string;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function serializeHistoryEntry(entry: IStatusHistoryEntry): StatusHistoryDto {
  return {
    id: entry._id.toString(),
    fromStatus: entry.fromStatus ?? null,
    toStatus: entry.toStatus,
    note: entry.note ?? "",
    changedAt: new Date(entry.changedAt).toISOString(),
  };
}

const RESUME_POPULATE_FIELDS =
  "name originalFilename format mimeType bytes fileUrl";

function extractResumeSerialization(
  resumeRef: IApplication["resumeId"] | IResume | null | undefined,
): {
  resumeId: string | null;
  resume: ApplicationResumeSummary | null;
} {
  if (!resumeRef) {
    return { resumeId: null, resume: null };
  }
  if (typeof resumeRef === "object" && "name" in resumeRef) {
    const populated = resumeRef as IResume;
    const id = populated._id.toString();
    return {
      resumeId: id,
      resume: {
        id,
        name: populated.name,
        originalFilename: populated.originalFilename,
        format: populated.format,
        mimeType: populated.mimeType,
        bytes: populated.bytes,
        fileUrl: populated.fileUrl,
      },
    };
  }
  return {
    resumeId: resumeRef.toString(),
    resume: null,
  };
}

async function resolveOwnedResumeId(
  userId: string,
  resumeId: string | null | undefined,
): Promise<mongoose.Types.ObjectId | null> {
  if (!resumeId) return null;
  const resume = await Resume.findOne({
    _id: resumeId,
    userId: new mongoose.Types.ObjectId(userId),
  }).select("_id");
  if (!resume) {
    throw new AppError("Selected resume not found", 404);
  }
  return resume._id;
}

export function serializeApplication(doc: IApplication): ApplicationDto {
  const sortedHistory = [...(doc.statusHistory || [])].sort(
    (a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime(),
  );
  const { resumeId, resume } = extractResumeSerialization(
    doc.resumeId as IApplication["resumeId"] | IResume | null | undefined,
  );

  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    company: doc.company,
    companyWebsite: doc.companyWebsite ?? "",
    jobTitle: doc.jobTitle,
    jobLink: doc.jobLink ?? "",
    postLink: doc.postLink ?? "",
    coverLetterLink: doc.coverLetterLink ?? "",
    jobDescription: doc.jobDescription ?? "",
    location: doc.location,
    workType: doc.workType,
    salary: doc.salary ?? "",
    source: doc.source,
    appliedDate: new Date(doc.appliedDate).toISOString(),
    contactPerson: doc.contactPerson ?? "",
    notes: doc.notes ?? "",
    resumeId,
    resume,
    status: doc.status,
    statusHistory: sortedHistory.map(serializeHistoryEntry),
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}

function parseDateBound(raw: string, isEndOfDay: boolean): Date {
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(raw);
  if (isDateOnly) {
    return new Date(`${raw}T${isEndOfDay ? "23:59:59.999" : "00:00:00.000"}Z`);
  }
  return new Date(raw);
}

export async function listApplications(
  userId: string,
  query: ListApplicationsQuery,
): Promise<ApplicationDto[]> {
  const filter: FilterQuery<IApplication> = {
    userId: new mongoose.Types.ObjectId(userId),
  };

  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [
      { company: pattern },
      { jobTitle: pattern },
      { location: pattern },
      { source: pattern },
      { contactPerson: pattern },
    ];
  }

  if (query.status) {
    const requested = query.status
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (requested.length > 0) {
      const invalid = requested.filter((s) => !isValidApplicationStatus(s));
      if (invalid.length > 0) {
        throw new AppError(`Invalid status filter: ${invalid.join(", ")}`, 400);
      }
      filter.status =
        requested.length === 1
          ? (requested[0] as ApplicationStatus)
          : { $in: requested as ApplicationStatus[] };
    }
  }

  if (query.workType) {
    filter.workType = query.workType;
  }

  if (query.dateFrom || query.dateTo) {
    const appliedDateFilter: Record<string, Date> = {};
    if (query.dateFrom) {
      appliedDateFilter.$gte = parseDateBound(query.dateFrom, false);
    }
    if (query.dateTo) {
      appliedDateFilter.$lte = parseDateBound(query.dateTo, true);
    }
    filter.appliedDate = appliedDateFilter;
  }

  const sortOrderNum = query.sortOrder === "asc" ? 1 : -1;

  if (query.sortBy === "status") {
    const docs = await Application.find(filter)
      .populate("resumeId", RESUME_POPULATE_FIELDS)
      .sort({ updatedAt: -1 });
    docs.sort((a, b) => {
      const orderA = APPLICATION_STATUS_MAP[a.status]?.order ?? 99;
      const orderB = APPLICATION_STATUS_MAP[b.status]?.order ?? 99;
      if (orderA !== orderB) {
        return (orderA - orderB) * sortOrderNum;
      }
      return b.appliedDate.getTime() - a.appliedDate.getTime();
    });
    return docs.map(serializeApplication);
  }

  const sortFieldMap: Record<string, string> = {
    appliedDate: "appliedDate",
    updatedAt: "updatedAt",
    company: "company",
    jobTitle: "jobTitle",
  };
  const sortField = sortFieldMap[query.sortBy] || "appliedDate";

  const docs = await Application.find(filter)
    .populate("resumeId", RESUME_POPULATE_FIELDS)
    .collation({ locale: "en", strength: 2 })
    .sort({ [sortField]: sortOrderNum, createdAt: -1 });

  return docs.map(serializeApplication);
}

export async function createApplication(
  userId: string,
  input: CreateApplicationInput,
): Promise<ApplicationDto> {
  const appliedDate = input.appliedDate
    ? parseDateBound(input.appliedDate, false)
    : new Date();
  const initialStatus = input.status ?? "applied";
  const resolvedResumeId = await resolveOwnedResumeId(userId, input.resumeId);

  const doc = await Application.create({
    userId: new mongoose.Types.ObjectId(userId),
    company: input.company,
    companyWebsite: input.companyWebsite || undefined,
    jobTitle: input.jobTitle,
    jobLink: input.jobLink || undefined,
    postLink: input.postLink || undefined,
    coverLetterLink: input.coverLetterLink || undefined,
    jobDescription: input.jobDescription || undefined,
    location: input.location,
    workType: input.workType,
    salary: input.salary || undefined,
    source: input.source,
    appliedDate,
    contactPerson: input.contactPerson || undefined,
    notes: input.notes || undefined,
    resumeId: resolvedResumeId,
    status: initialStatus,
    statusHistory: [
      {
        fromStatus: null,
        toStatus: initialStatus,
        note: input.statusNote || "Application created",
        changedAt: new Date(),
      },
    ],
  });

  await doc.populate("resumeId", RESUME_POPULATE_FIELDS);
  return serializeApplication(doc);
}

export async function getApplicationById(
  userId: string,
  applicationId: string,
): Promise<ApplicationDto> {
  const doc = await Application.findOne({
    _id: applicationId,
    userId: new mongoose.Types.ObjectId(userId),
  }).populate("resumeId", RESUME_POPULATE_FIELDS);

  if (!doc) {
    throw new AppError("Job application not found", 404);
  }

  return serializeApplication(doc);
}

export async function updateApplication(
  userId: string,
  applicationId: string,
  input: UpdateApplicationInput,
): Promise<ApplicationDto> {
  const doc = await Application.findOne({
    _id: applicationId,
    userId: new mongoose.Types.ObjectId(userId),
  });

  if (!doc) {
    throw new AppError("Job application not found", 404);
  }

  if (input.company !== undefined) doc.company = input.company;
  if (input.companyWebsite !== undefined) {
    doc.companyWebsite = input.companyWebsite || undefined;
  }
  if (input.jobTitle !== undefined) doc.jobTitle = input.jobTitle;
  if (input.jobLink !== undefined) doc.jobLink = input.jobLink || undefined;
  if (input.postLink !== undefined) doc.postLink = input.postLink || undefined;
  if (input.coverLetterLink !== undefined) {
    doc.coverLetterLink = input.coverLetterLink || undefined;
  }
  if (input.jobDescription !== undefined) {
    doc.jobDescription = input.jobDescription || undefined;
  }
  if (input.location !== undefined) doc.location = input.location;
  if (input.workType !== undefined) doc.workType = input.workType;
  if (input.salary !== undefined) doc.salary = input.salary || undefined;
  if (input.source !== undefined) doc.source = input.source;
  if (input.appliedDate !== undefined) {
    doc.appliedDate = parseDateBound(input.appliedDate, false);
  }
  if (input.contactPerson !== undefined) {
    doc.contactPerson = input.contactPerson || undefined;
  }
  if (input.notes !== undefined) doc.notes = input.notes || undefined;
  if (input.resumeId !== undefined) {
    doc.resumeId = await resolveOwnedResumeId(userId, input.resumeId);
  }

  if (input.status !== undefined && input.status !== doc.status) {
    const previousStatus = doc.status;
    doc.status = input.status;
    doc.statusHistory.push({
      _id: new mongoose.Types.ObjectId(),
      fromStatus: previousStatus,
      toStatus: input.status,
      note: input.statusNote || undefined,
      changedAt: new Date(),
    });
  }

  await doc.save();
  await doc.populate("resumeId", RESUME_POPULATE_FIELDS);
  return serializeApplication(doc);
}

export async function changeApplicationStatus(
  userId: string,
  applicationId: string,
  input: ChangeStatusInput,
): Promise<ApplicationDto> {
  const doc = await Application.findOne({
    _id: applicationId,
    userId: new mongoose.Types.ObjectId(userId),
  });

  if (!doc) {
    throw new AppError("Job application not found", 404);
  }

  if (doc.status === input.status) {
    const label = APPLICATION_STATUS_MAP[input.status]?.label ?? input.status;
    throw new AppError(`Application is already in "${label}" status`, 400);
  }

  const previousStatus = doc.status;
  doc.status = input.status;
  doc.statusHistory.push({
    _id: new mongoose.Types.ObjectId(),
    fromStatus: previousStatus,
    toStatus: input.status,
    note: input.note || undefined,
    changedAt: input.changedAt ? new Date(input.changedAt) : new Date(),
  });

  await doc.save();
  await doc.populate("resumeId", RESUME_POPULATE_FIELDS);
  return serializeApplication(doc);
}

export async function deleteApplication(
  userId: string,
  applicationId: string,
): Promise<{ id: string }> {
  const deleted = await Application.findOneAndDelete({
    _id: applicationId,
    userId: new mongoose.Types.ObjectId(userId),
  });

  if (!deleted) {
    throw new AppError("Job application not found", 404);
  }

  await Interview.deleteMany({
    userId: new mongoose.Types.ObjectId(userId),
    applicationId: deleted._id,
  });

  return { id: deleted._id.toString() };
}
