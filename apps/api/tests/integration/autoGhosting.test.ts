import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import cron from "node-cron";
import app from "../../src/app.js";
import env from "../../src/config/env.js";
import {
  connectDatabase,
  disconnectDatabase,
} from "../../src/config/database.js";
import {
  AUTO_GHOSTING_CRON_EXPRESSION,
  AUTO_GHOSTING_TIMEZONE,
  getAutoGhostingJob,
  startAutoGhostingJob,
  stopAutoGhostingJob,
} from "../../src/jobs/autoGhosting.job.js";
import { ApplicationModel } from "../../src/modules/applications/application.model.js";
import {
  AUTO_GHOSTING_HISTORY_NOTE,
  autoGhostStaleApplications,
  getAutoGhostingCutoffDate,
} from "../../src/modules/applications/autoGhosting.service.js";
import { UserModel } from "../../src/modules/auth/user.model.js";

function getTestMongoUri(): string {
  const base =
    env.MONGODB_URI ||
    "mongodb://mongoadmin:frostednuggets@127.0.0.1:27017/hireflow?directConnection=true&authSource=admin";
  const url = new URL(base);
  url.pathname = "/hireflow_test";
  return url.toString();
}

async function requestJson(
  baseUrl: string,
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string;
  } = {},
) {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await res.json()) as Record<string, any>;
  return { status: res.status, data };
}

describe("Auto Ghosting Feature (Preference, Service & Daily 00:00 IST Cron)", () => {
  let server: http.Server;
  let baseUrl: string;
  let optedInUserId = "";
  let optedInToken = "";
  let optedOutUserId = "";

  before(async () => {
    await connectDatabase(getTestMongoUri());
    await Promise.all([
      UserModel.deleteMany({}),
      ApplicationModel.deleteMany({}),
    ]);

    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await stopAutoGhostingJob();
    await Promise.all([
      UserModel.deleteMany({}),
      ApplicationModel.deleteMany({}),
    ]);
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await disconnectDatabase();
  });

  it("computes the 6-month cutoff date without month-end overflow", () => {
    const augEnd = new Date("2026-08-31T18:30:00.000Z");
    const febCutoff = getAutoGhostingCutoffDate(augEnd, 6);
    assert.equal(febCutoff.toISOString(), "2026-02-28T18:30:00.000Z");

    const decMid = new Date("2026-12-15T18:30:00.000Z");
    const junCutoff = getAutoGhostingCutoffDate(decMid, 6);
    assert.equal(junCutoff.toISOString(), "2026-06-15T18:30:00.000Z");
  });

  it("persists and toggles autoGhostingEnabled via /api/auth/me", async () => {
    const regIn = await requestJson(baseUrl, "/api/auth/register", {
      method: "POST",
      body: {
        name: "Opted In User",
        email: "optin@example.com",
        password: "Password123!",
      },
    });
    assert.equal(regIn.status, 201);
    assert.equal(regIn.data.data.user.autoGhostingEnabled, false);
    optedInUserId = regIn.data.data.user.id;
    optedInToken = regIn.data.data.token;

    const regOut = await requestJson(baseUrl, "/api/auth/register", {
      method: "POST",
      body: {
        name: "Opted Out User",
        email: "optout@example.com",
        password: "Password123!",
      },
    });
    assert.equal(regOut.status, 201);
    assert.equal(regOut.data.data.user.autoGhostingEnabled, false);
    optedOutUserId = regOut.data.data.user.id;

    // Enable auto-ghosting alone without providing name/email
    const enableRes = await requestJson(baseUrl, "/api/auth/me", {
      method: "PATCH",
      token: optedInToken,
      body: { autoGhostingEnabled: true },
    });
    assert.equal(enableRes.status, 200);
    assert.equal(enableRes.data.data.user.autoGhostingEnabled, true);

    const meRes = await requestJson(baseUrl, "/api/auth/me", {
      token: optedInToken,
    });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.data.user.autoGhostingEnabled, true);

    // Toggle off and back on
    const disableRes = await requestJson(baseUrl, "/api/auth/me", {
      method: "PATCH",
      token: optedInToken,
      body: { autoGhostingEnabled: false },
    });
    assert.equal(disableRes.status, 200);
    assert.equal(disableRes.data.data.user.autoGhostingEnabled, false);

    const reEnableRes = await requestJson(baseUrl, "/api/auth/me", {
      method: "PATCH",
      token: optedInToken,
      body: { autoGhostingEnabled: true },
    });
    assert.equal(reEnableRes.status, 200);
    assert.equal(reEnableRes.data.data.user.autoGhostingEnabled, true);
  });

  it("marks only opted-in users' stale active applications as ghosted and records history", async () => {
    const runAt = new Date("2026-12-15T18:30:00.000Z"); // 00:00 IST on Dec 16
    const sevenMonthsAgo = new Date("2026-05-10T10:00:00.000Z");
    const exactSixMonthsAgo = new Date("2026-06-15T18:30:00.000Z");
    const twoMonthsAgo = new Date("2026-10-15T10:00:00.000Z");

    const baseFields = {
      location: "Bengaluru, India",
      workType: "remote" as const,
      source: "LinkedIn",
    };

    const [
      staleApplied,
      staleRound1,
      recentApplied,
      staleWishlist,
      staleRejected,
      optedOutStale,
    ] = await Promise.all([
      ApplicationModel.create({
        ...baseFields,
        userId: optedInUserId,
        company: "Stale Applied Corp",
        jobTitle: "Backend Engineer",
        appliedDate: sevenMonthsAgo,
        status: "applied",
        statusHistory: [
          {
            fromStatus: null,
            toStatus: "applied",
            note: "Application created",
            changedAt: sevenMonthsAgo,
          },
        ],
      }),
      ApplicationModel.create({
        ...baseFields,
        userId: optedInUserId,
        company: "Stale Interview Co",
        jobTitle: "Full Stack Engineer",
        appliedDate: sevenMonthsAgo,
        status: "round_1",
        statusHistory: [
          {
            fromStatus: null,
            toStatus: "applied",
            note: "Application created",
            changedAt: sevenMonthsAgo,
          },
          {
            fromStatus: "applied",
            toStatus: "round_1",
            note: "First round completed",
            changedAt: exactSixMonthsAgo,
          },
        ],
      }),
      ApplicationModel.create({
        ...baseFields,
        userId: optedInUserId,
        company: "Recent Active Co",
        jobTitle: "Platform Engineer",
        appliedDate: twoMonthsAgo,
        status: "screening",
        statusHistory: [
          {
            fromStatus: null,
            toStatus: "screening",
            note: "Recruiter call",
            changedAt: twoMonthsAgo,
          },
        ],
      }),
      ApplicationModel.create({
        ...baseFields,
        userId: optedInUserId,
        company: "Old Wishlist Co",
        jobTitle: "Staff Engineer",
        appliedDate: sevenMonthsAgo,
        status: "wishlist",
        statusHistory: [
          {
            fromStatus: null,
            toStatus: "wishlist",
            note: "Saved role",
            changedAt: sevenMonthsAgo,
          },
        ],
      }),
      ApplicationModel.create({
        ...baseFields,
        userId: optedInUserId,
        company: "Old Rejected Co",
        jobTitle: "SDE II",
        appliedDate: sevenMonthsAgo,
        status: "rejected",
        statusHistory: [
          {
            fromStatus: null,
            toStatus: "rejected",
            note: "Not selected",
            changedAt: sevenMonthsAgo,
          },
        ],
      }),
      ApplicationModel.create({
        ...baseFields,
        userId: optedOutUserId,
        company: "Opted Out Corp",
        jobTitle: "Frontend Engineer",
        appliedDate: sevenMonthsAgo,
        status: "applied",
        statusHistory: [
          {
            fromStatus: null,
            toStatus: "applied",
            note: "Application created",
            changedAt: sevenMonthsAgo,
          },
        ],
      }),
    ]);

    // Backdate updatedAt directly in MongoDB to simulate 6+ months of inactivity
    await Promise.all([
      ApplicationModel.collection.updateOne(
        { _id: staleApplied._id },
        { $set: { updatedAt: sevenMonthsAgo } },
      ),
      ApplicationModel.collection.updateOne(
        { _id: staleRound1._id },
        { $set: { updatedAt: exactSixMonthsAgo } },
      ),
      ApplicationModel.collection.updateOne(
        { _id: recentApplied._id },
        { $set: { updatedAt: twoMonthsAgo } },
      ),
      ApplicationModel.collection.updateOne(
        { _id: staleWishlist._id },
        { $set: { updatedAt: sevenMonthsAgo } },
      ),
      ApplicationModel.collection.updateOne(
        { _id: staleRejected._id },
        { $set: { updatedAt: sevenMonthsAgo } },
      ),
      ApplicationModel.collection.updateOne(
        { _id: optedOutStale._id },
        { $set: { updatedAt: sevenMonthsAgo } },
      ),
    ]);

    const firstRun = await autoGhostStaleApplications(runAt);
    assert.equal(firstRun.matchedUsers, 1);
    assert.equal(firstRun.ghostedCount, 2);

    const [
      afterApplied,
      afterRound1,
      afterRecent,
      afterWishlist,
      afterRejected,
      afterOptedOut,
    ] = await Promise.all([
      ApplicationModel.findById(staleApplied._id),
      ApplicationModel.findById(staleRound1._id),
      ApplicationModel.findById(recentApplied._id),
      ApplicationModel.findById(staleWishlist._id),
      ApplicationModel.findById(staleRejected._id),
      ApplicationModel.findById(optedOutStale._id),
    ]);

    assert.equal(afterApplied?.status, "ghosted");
    const lastAppliedHistory = afterApplied?.statusHistory.at(-1);
    assert.equal(lastAppliedHistory?.fromStatus, "applied");
    assert.equal(lastAppliedHistory?.toStatus, "ghosted");
    assert.equal(lastAppliedHistory?.note, AUTO_GHOSTING_HISTORY_NOTE);
    assert.equal(lastAppliedHistory?.changedAt.toISOString(), runAt.toISOString());

    assert.equal(afterRound1?.status, "ghosted");
    const lastRound1History = afterRound1?.statusHistory.at(-1);
    assert.equal(lastRound1History?.fromStatus, "round_1");
    assert.equal(lastRound1History?.toStatus, "ghosted");

    assert.equal(afterRecent?.status, "screening");
    assert.equal(afterWishlist?.status, "wishlist");
    assert.equal(afterRejected?.status, "rejected");
    assert.equal(afterOptedOut?.status, "applied");

    // Second run is idempotent
    const secondRun = await autoGhostStaleApplications(runAt);
    assert.equal(secondRun.matchedUsers, 1);
    assert.equal(secondRun.ghostedCount, 0);
  });

  it("schedules the daily 00:00 IST cron job and cleans up cleanly", async () => {
    assert.equal(cron.validate(AUTO_GHOSTING_CRON_EXPRESSION), true);
    assert.equal(AUTO_GHOSTING_CRON_EXPRESSION, "0 0 * * *");
    assert.equal(AUTO_GHOSTING_TIMEZONE, "Asia/Kolkata");

    const task = startAutoGhostingJob();
    assert.equal(getAutoGhostingJob(), task);
    assert.equal(task.getPattern(), "0 0 * * *");

    const nextRun = task.getNextRun();
    assert.ok(nextRun instanceof Date);
    // 00:00 IST (UTC+05:30) is always 18:30 UTC
    assert.equal(nextRun.getUTCHours(), 18);
    assert.equal(nextRun.getUTCMinutes(), 30);

    await stopAutoGhostingJob();
    assert.equal(getAutoGhostingJob(), null);
  });
});
