import mongoose, { type FilterQuery } from "mongoose";
import {
  isValidInterviewStatus,
  type ApplicationStatus,
  type InterviewMode,
  type InterviewRoundType,
  type InterviewStatus,
  type WorkType,
} from "@hireflow/shared";
import AppError from "../../common/errors/AppError.js";
import {
  Application,
  type IApplication,
} from "../applications/application.model.js";
import { Interview, type IInterview } from "./interview.model.js";
import type {
  CreateInterviewInput,
  ListInterviewsQuery,
  UpdateInterviewInput,
} from "./interviews.validation.js";

export interface InterviewApplicationSummary {
  id: string;
  company: string;
  companyWebsite: string;
  jobTitle: string;
  location: string;
  workType: WorkType;
  status: ApplicationStatus;
}

export interface InterviewDto {
  id: string;
  userId: string;
  applicationId: string;
  application: InterviewApplicationSummary | null;
  title: string;
  roundType: InterviewRoundType;
  scheduledAt: string;
  durationMinutes: number;
  mode: InterviewMode;
  meetingLink: string;
  location: string;
  interviewer: string;
  notes: string;
  status: InterviewStatus;
  createdAt: string;
  updatedAt: string;
}

const APPLICATION_POPULATE_FIELDS =
  "company companyWebsite jobTitle location workType status";

function extractApplicationSummary(
  appRef: IInterview["applicationId"] | IApplication | null | undefined,
): {
  applicationId: string;
  application: InterviewApplicationSummary | null;
} {
  if (appRef && typeof appRef === "object" && "company" in appRef) {
    const populated = appRef as IApplication;
    const id = populated._id.toString();
    return {
      applicationId: id,
      application: {
        id,
        company: populated.company,
        companyWebsite: populated.companyWebsite ?? "",
        jobTitle: populated.jobTitle,
        location: populated.location,
        workType: populated.workType,
        status: populated.status,
      },
    };
  }
  return {
    applicationId: appRef ? appRef.toString() : "",
    application: null,
  };
}

export function serializeInterview(doc: IInterview): InterviewDto {
  const { applicationId, application } = extractApplicationSummary(
    doc.applicationId as IInterview["applicationId"] | IApplication,
  );

  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    applicationId,
    application,
    title: doc.title,
    roundType: doc.roundType,
    scheduledAt: new Date(doc.scheduledAt).toISOString(),
    durationMinutes: doc.durationMinutes,
    mode: doc.mode,
    meetingLink: doc.meetingLink ?? "",
    location: doc.location ?? "",
    interviewer: doc.interviewer ?? "",
    notes: doc.notes ?? "",
    status: doc.status,
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}

async function resolveOwnedApplicationId(
  userId: string,
  applicationId: string,
): Promise<mongoose.Types.ObjectId> {
  const application = await Application.findOne({
    _id: applicationId,
    userId: new mongoose.Types.ObjectId(userId),
  }).select("_id");

  if (!application) {
    throw new AppError("Linked job application not found", 404);
  }

  return application._id;
}

export async function listInterviews(
  userId: string,
  query: ListInterviewsQuery,
): Promise<InterviewDto[]> {
  const filter: FilterQuery<IInterview> = {
    userId: new mongoose.Types.ObjectId(userId),
  };

  if (query.applicationId) {
    filter.applicationId = new mongoose.Types.ObjectId(query.applicationId);
  }

  if (query.roundType) {
    filter.roundType = query.roundType;
  }

  if (query.mode) {
    filter.mode = query.mode;
  }

  if (query.status) {
    const requested = query.status
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (requested.length > 0) {
      const invalid = requested.filter((s) => !isValidInterviewStatus(s));
      if (invalid.length > 0) {
        throw new AppError(`Invalid status filter: ${invalid.join(", ")}`, 400);
      }
      filter.status =
        requested.length === 1
          ? (requested[0] as InterviewStatus)
          : { $in: requested as InterviewStatus[] };
    }
  }

  const now = new Date();
  if (query.scope === "upcoming") {
    filter.scheduledAt = { $gte: now };
    if (!filter.status) {
      filter.status = { $in: ["scheduled", "rescheduled"] };
    }
  } else if (query.scope === "past") {
    filter.$or = [
      { scheduledAt: { $lt: now } },
      { status: { $in: ["completed", "cancelled"] } },
    ];
  }

  const sortOrder = query.scope === "past" ? -1 : 1;

  const docs = await Interview.find(filter)
    .populate("applicationId", APPLICATION_POPULATE_FIELDS)
    .sort({ scheduledAt: sortOrder, createdAt: -1 });

  let serialized = docs.map(serializeInterview);

  if (query.search) {
    const q = query.search.toLowerCase();
    serialized = serialized.filter((item) => {
      return (
        item.title.toLowerCase().includes(q) ||
        item.interviewer.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q) ||
        (item.application?.company.toLowerCase().includes(q) ?? false) ||
        (item.application?.jobTitle.toLowerCase().includes(q) ?? false)
      );
    });
  }

  return serialized;
}

export async function getUpcomingInterviewsSnapshot(
  userId: string,
  limit = 5,
): Promise<{ count: number; items: InterviewDto[] }> {
  const filter: FilterQuery<IInterview> = {
    userId: new mongoose.Types.ObjectId(userId),
    scheduledAt: { $gte: new Date() },
    status: { $in: ["scheduled", "rescheduled"] },
  };

  const [count, docs] = await Promise.all([
    Interview.countDocuments(filter),
    Interview.find(filter)
      .populate("applicationId", APPLICATION_POPULATE_FIELDS)
      .sort({ scheduledAt: 1, createdAt: -1 })
      .limit(limit),
  ]);

  return {
    count,
    items: docs.map(serializeInterview),
  };
}

export async function getInterviewById(
  userId: string,
  interviewId: string,
): Promise<InterviewDto> {
  const doc = await Interview.findOne({
    _id: interviewId,
    userId: new mongoose.Types.ObjectId(userId),
  }).populate("applicationId", APPLICATION_POPULATE_FIELDS);

  if (!doc) {
    throw new AppError("Scheduled interview not found", 404);
  }

  return serializeInterview(doc);
}

export async function createInterview(
  userId: string,
  input: CreateInterviewInput,
): Promise<InterviewDto> {
  const ownedApplicationId = await resolveOwnedApplicationId(
    userId,
    input.applicationId,
  );

  const doc = await Interview.create({
    userId: new mongoose.Types.ObjectId(userId),
    applicationId: ownedApplicationId,
    title: input.title,
    roundType: input.roundType,
    scheduledAt: new Date(input.scheduledAt),
    durationMinutes: input.durationMinutes,
    mode: input.mode,
    meetingLink: input.meetingLink || undefined,
    location: input.location || undefined,
    interviewer: input.interviewer || undefined,
    notes: input.notes || undefined,
    status: input.status,
  });

  await doc.populate("applicationId", APPLICATION_POPULATE_FIELDS);
  return serializeInterview(doc);
}

export async function updateInterview(
  userId: string,
  interviewId: string,
  input: UpdateInterviewInput,
): Promise<InterviewDto> {
  const doc = await Interview.findOne({
    _id: interviewId,
    userId: new mongoose.Types.ObjectId(userId),
  });

  if (!doc) {
    throw new AppError("Scheduled interview not found", 404);
  }

  if (input.applicationId !== undefined) {
    doc.applicationId = await resolveOwnedApplicationId(
      userId,
      input.applicationId,
    );
  }
  if (input.title !== undefined) doc.title = input.title;
  if (input.roundType !== undefined) doc.roundType = input.roundType;
  if (input.scheduledAt !== undefined) {
    doc.scheduledAt = new Date(input.scheduledAt);
  }
  if (input.durationMinutes !== undefined) {
    doc.durationMinutes = input.durationMinutes;
  }
  if (input.mode !== undefined) doc.mode = input.mode;
  if (input.meetingLink !== undefined) {
    doc.meetingLink = input.meetingLink || undefined;
  }
  if (input.location !== undefined) {
    doc.location = input.location || undefined;
  }
  if (input.interviewer !== undefined) {
    doc.interviewer = input.interviewer || undefined;
  }
  if (input.notes !== undefined) doc.notes = input.notes || undefined;
  if (input.status !== undefined) doc.status = input.status;

  await doc.save();
  await doc.populate("applicationId", APPLICATION_POPULATE_FIELDS);
  return serializeInterview(doc);
}

export async function deleteInterview(
  userId: string,
  interviewId: string,
): Promise<{ id: string }> {
  const deleted = await Interview.findOneAndDelete({
    _id: interviewId,
    userId: new mongoose.Types.ObjectId(userId),
  });

  if (!deleted) {
    throw new AppError("Scheduled interview not found", 404);
  }

  return { id: deleted._id.toString() };
}
