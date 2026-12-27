import mongoose, { Schema, type Document, type Model } from "mongoose";
import {
  INTERVIEW_DEFAULT_DURATION_MINUTES,
  INTERVIEW_MODE_KEYS,
  INTERVIEW_ROUND_TYPE_KEYS,
  SCHEDULED_INTERVIEW_STATUS_KEYS,
  type InterviewMode,
  type InterviewRoundType,
  type InterviewStatus,
} from "@hireflow/shared";

export interface IInterview extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  applicationId: mongoose.Types.ObjectId;
  title: string;
  roundType: InterviewRoundType;
  scheduledAt: Date;
  durationMinutes: number;
  mode: InterviewMode;
  meetingLink?: string;
  location?: string;
  interviewer?: string;
  notes?: string;
  status: InterviewStatus;
  createdAt: Date;
  updatedAt: Date;
}

const interviewSchema = new Schema<IInterview>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    applicationId: {
      type: Schema.Types.ObjectId,
      ref: "Application",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    roundType: {
      type: String,
      enum: INTERVIEW_ROUND_TYPE_KEYS,
      required: true,
      default: "technical",
    },
    scheduledAt: {
      type: Date,
      required: true,
      index: true,
    },
    durationMinutes: {
      type: Number,
      required: true,
      min: 5,
      max: 480,
      default: INTERVIEW_DEFAULT_DURATION_MINUTES,
    },
    mode: {
      type: String,
      enum: INTERVIEW_MODE_KEYS,
      required: true,
      default: "video",
    },
    meetingLink: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    location: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    interviewer: {
      type: String,
      trim: true,
      maxlength: 160,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 5000,
    },
    status: {
      type: String,
      enum: SCHEDULED_INTERVIEW_STATUS_KEYS,
      required: true,
      default: "scheduled",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

interviewSchema.index({ userId: 1, scheduledAt: 1 });
interviewSchema.index({ userId: 1, status: 1, scheduledAt: 1 });
interviewSchema.index({ userId: 1, applicationId: 1, scheduledAt: 1 });

export const Interview: Model<IInterview> =
  mongoose.models.Interview ||
  mongoose.model<IInterview>("Interview", interviewSchema);
export const InterviewModel = Interview;
