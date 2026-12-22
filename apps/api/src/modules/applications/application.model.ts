import mongoose, { Schema, type Document, type Model } from "mongoose";
import {
  APPLICATION_STATUS_KEYS,
  WORK_TYPE_KEYS,
  type ApplicationStatus,
  type WorkType,
} from "@hireflow/shared";

export interface IStatusHistoryEntry {
  _id: mongoose.Types.ObjectId;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  note?: string;
  changedAt: Date;
}

export interface IApplication extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  company: string;
  companyWebsite?: string;
  jobTitle: string;
  jobLink?: string;
  postLink?: string;
  coverLetterLink?: string;
  jobDescription?: string;
  location: string;
  workType: WorkType;
  salary?: string;
  source: string;
  appliedDate: Date;
  contactPerson?: string;
  notes?: string;
  resumeId?: mongoose.Types.ObjectId | null;
  status: ApplicationStatus;
  statusHistory: IStatusHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const statusHistorySchema = new Schema<IStatusHistoryEntry>(
  {
    fromStatus: {
      type: String,
      enum: [...APPLICATION_STATUS_KEYS, null],
      default: null,
    },
    toStatus: {
      type: String,
      enum: APPLICATION_STATUS_KEYS,
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    changedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    _id: true,
    versionKey: false,
  },
);

const applicationSchema = new Schema<IApplication>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    company: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    companyWebsite: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    jobTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    jobLink: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    postLink: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    coverLetterLink: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    jobDescription: {
      type: String,
      trim: true,
      maxlength: 20000,
    },
    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    workType: {
      type: String,
      enum: WORK_TYPE_KEYS,
      required: true,
    },
    salary: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    source: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    appliedDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    contactPerson: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 5000,
    },
    resumeId: {
      type: Schema.Types.ObjectId,
      ref: "Resume",
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: APPLICATION_STATUS_KEYS,
      required: true,
      default: "applied",
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

applicationSchema.index({ userId: 1, appliedDate: -1 });
applicationSchema.index({ userId: 1, status: 1, appliedDate: -1 });
applicationSchema.index({ userId: 1, workType: 1 });
applicationSchema.index({ userId: 1, updatedAt: -1 });
applicationSchema.index({ userId: 1, resumeId: 1 });

export const Application: Model<IApplication> =
  mongoose.models.Application ||
  mongoose.model<IApplication>("Application", applicationSchema);
export const ApplicationModel = Application;
