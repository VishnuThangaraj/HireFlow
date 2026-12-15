import mongoose from "mongoose";
import {
  ACTIVE_PIPELINE_STATUS_KEYS,
  AUTO_GHOSTING_INACTIVITY_MONTHS,
  type ApplicationStatus,
} from "@hireflow/shared";
import { User } from "../auth/user.model.js";
import { Application } from "./application.model.js";

export const AUTO_GHOSTING_HISTORY_NOTE = `Automatically marked as ghosted after ${AUTO_GHOSTING_INACTIVITY_MONTHS} months of inactivity.`;

const BULK_BATCH_SIZE = 500;

export interface AutoGhostingResult {
  matchedUsers: number;
  ghostedCount: number;
  cutoffDate: Date;
}

/**
 * Returns the UTC timestamp N calendar months before `now`, clamping the
 * day of month so dates like August 31 clamp to February 28/29 rather than
 * overflowing into March.
 */
export function getAutoGhostingCutoffDate(
  now: Date = new Date(),
  months: number = AUTO_GHOSTING_INACTIVITY_MONTHS,
): Date {
  const cutoff = new Date(now);
  const targetDay = cutoff.getUTCDate();
  cutoff.setUTCDate(1);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - months);
  const lastDayOfTargetMonth = new Date(
    Date.UTC(cutoff.getUTCFullYear(), cutoff.getUTCMonth() + 1, 0),
  ).getUTCDate();
  cutoff.setUTCDate(Math.min(targetDay, lastDayOfTargetMonth));
  return cutoff;
}

export async function autoGhostStaleApplications(
  now: Date = new Date(),
): Promise<AutoGhostingResult> {
  const cutoffDate = getAutoGhostingCutoffDate(now);

  const enabledUsers = await User.find({ autoGhostingEnabled: true })
    .select("_id")
    .lean<Array<{ _id: mongoose.Types.ObjectId }>>();

  if (enabledUsers.length === 0) {
    return { matchedUsers: 0, ghostedCount: 0, cutoffDate };
  }

  const enabledUserIds = enabledUsers.map((u) => u._id);

  const staleApplications = await Application.find({
    userId: { $in: enabledUserIds },
    status: { $in: [...ACTIVE_PIPELINE_STATUS_KEYS] },
    updatedAt: { $lte: cutoffDate },
  })
    .select("_id status")
    .lean<Array<{ _id: mongoose.Types.ObjectId; status: ApplicationStatus }>>();

  if (staleApplications.length === 0) {
    return {
      matchedUsers: enabledUserIds.length,
      ghostedCount: 0,
      cutoffDate,
    };
  }

  let ghostedCount = 0;

  for (let i = 0; i < staleApplications.length; i += BULK_BATCH_SIZE) {
    const batch = staleApplications.slice(i, i + BULK_BATCH_SIZE);
    const result = await Application.bulkWrite(
      batch.map((app) => ({
        updateOne: {
          filter: { _id: app._id, status: app.status },
          update: {
            $set: {
              status: "ghosted" as ApplicationStatus,
              updatedAt: now,
            },
            $push: {
              statusHistory: {
                _id: new mongoose.Types.ObjectId(),
                fromStatus: app.status,
                toStatus: "ghosted" as ApplicationStatus,
                note: AUTO_GHOSTING_HISTORY_NOTE,
                changedAt: now,
              },
            },
          },
        },
      })),
      { ordered: false },
    );

    ghostedCount += result.modifiedCount;
  }

  return {
    matchedUsers: enabledUserIds.length,
    ghostedCount,
    cutoffDate,
  };
}
