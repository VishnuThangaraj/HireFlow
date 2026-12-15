import cron, { type ScheduledTask } from "node-cron";
import { connectDatabase } from "../config/database.js";
import {
  autoGhostStaleApplications,
  type AutoGhostingResult,
} from "../modules/applications/autoGhosting.service.js";

export const AUTO_GHOSTING_CRON_EXPRESSION = "0 0 * * *";
export const AUTO_GHOSTING_TIMEZONE = "Asia/Kolkata";
export const AUTO_GHOSTING_TASK_NAME = "auto-ghost-stale-applications";

let scheduledTask: ScheduledTask | null = null;

export async function executeAutoGhostingTask(
  now: Date = new Date(),
): Promise<AutoGhostingResult | null> {
  try {
    await connectDatabase();
    const result = await autoGhostStaleApplications(now);
    console.log(
      `[CRON:${AUTO_GHOSTING_TASK_NAME}] Checked ${result.matchedUsers} opted-in user(s); marked ${result.ghostedCount} stale application(s) as ghosted (cutoff ${result.cutoffDate.toISOString()}).`,
    );
    return result;
  } catch (error) {
    console.error(`[CRON:${AUTO_GHOSTING_TASK_NAME}] Execution failed:`, error);
    return null;
  }
}

export function startAutoGhostingJob(): ScheduledTask {
  if (scheduledTask) {
    return scheduledTask;
  }

  scheduledTask = cron.schedule(
    AUTO_GHOSTING_CRON_EXPRESSION,
    async () => {
      await executeAutoGhostingTask();
    },
    {
      timezone: AUTO_GHOSTING_TIMEZONE,
      noOverlap: true,
      name: AUTO_GHOSTING_TASK_NAME,
      unref: true,
    },
  );

  const nextRun = scheduledTask.getNextRun();
  console.log(
    `[CRON:${AUTO_GHOSTING_TASK_NAME}] Scheduled "${AUTO_GHOSTING_CRON_EXPRESSION}" (${AUTO_GHOSTING_TIMEZONE})${nextRun ? `; next run at ${nextRun.toISOString()}` : ""}.`,
  );

  return scheduledTask;
}

export async function stopAutoGhostingJob(): Promise<void> {
  if (!scheduledTask) return;
  const task = scheduledTask;
  scheduledTask = null;
  await task.stop();
  await task.destroy();
}

export function getAutoGhostingJob(): ScheduledTask | null {
  return scheduledTask;
}
