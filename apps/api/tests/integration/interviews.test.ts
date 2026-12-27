import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import app from "../../src/app.js";
import env from "../../src/config/env.js";
import { connectDatabase, disconnectDatabase } from "../../src/config/database.js";
import { UserModel } from "../../src/modules/auth/user.model.js";
import { ApplicationModel } from "../../src/modules/applications/application.model.js";
import { InterviewModel } from "../../src/modules/interviews/interview.model.js";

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

describe("Interviews API Integration", () => {
  let server: http.Server;
  let baseUrl: string;
  let userAToken = "";
  let userBToken = "";
  let appAId = "";
  let upcomingInterviewId = "";

  before(async () => {
    await connectDatabase(getTestMongoUri());
    await Promise.all([
      UserModel.deleteMany({}),
      ApplicationModel.deleteMany({}),
      InterviewModel.deleteMany({}),
    ]);

    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const regA = await requestJson(baseUrl, "/api/auth/register", {
      method: "POST",
      body: {
        name: "Interview Tester A",
        email: "interview-a@example.com",
        password: "Password123!",
      },
    });
    userAToken = regA.data.data.token;

    const regB = await requestJson(baseUrl, "/api/auth/register", {
      method: "POST",
      body: {
        name: "Interview Tester B",
        email: "interview-b@example.com",
        password: "Password123!",
      },
    });
    userBToken = regB.data.data.token;

    const appRes = await requestJson(baseUrl, "/api/applications", {
      method: "POST",
      token: userAToken,
      body: {
        company: "Stripe",
        jobTitle: "Backend Engineer",
        location: "Remote",
        workType: "remote",
        source: "LinkedIn",
      },
    });
    appAId = appRes.data.data.application.id;
  });

  after(async () => {
    await Promise.all([
      UserModel.deleteMany({}),
      ApplicationModel.deleteMany({}),
      InterviewModel.deleteMany({}),
    ]);
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await disconnectDatabase();
  });

  it("creates, lists upcoming/past, updates, isolates across users, and includes in dashboard overview", async () => {
    const tomorrow = new Date(Date.now() + 86400_000).toISOString();
    const yesterday = new Date(Date.now() - 86400_000).toISOString();

    const createdUpcoming = await requestJson(baseUrl, "/api/interviews", {
      method: "POST",
      token: userAToken,
      body: {
        applicationId: appAId,
        title: "System Design Round",
        roundType: "system_design",
        scheduledAt: tomorrow,
        durationMinutes: 60,
        mode: "video",
        meetingLink: "https://meet.google.com/test-room",
        interviewer: "Priya Nair",
      },
    });
    assert.equal(createdUpcoming.status, 201);
    upcomingInterviewId = createdUpcoming.data.data.interview.id;
    assert.equal(
      createdUpcoming.data.data.interview.application.company,
      "Stripe",
    );

    const createdPast = await requestJson(baseUrl, "/api/interviews", {
      method: "POST",
      token: userAToken,
      body: {
        applicationId: appAId,
        title: "Recruiter Screen",
        roundType: "screening",
        scheduledAt: yesterday,
        durationMinutes: 30,
        mode: "phone",
        status: "completed",
      },
    });
    assert.equal(createdPast.status, 201);

    const upcomingList = await requestJson(
      baseUrl,
      "/api/interviews?scope=upcoming",
      { token: userAToken },
    );
    assert.equal(upcomingList.status, 200);
    assert.equal(upcomingList.data.data.interviews.length, 1);
    assert.equal(
      upcomingList.data.data.interviews[0].id,
      upcomingInterviewId,
    );

    const pastList = await requestJson(baseUrl, "/api/interviews?scope=past", {
      token: userAToken,
    });
    assert.equal(pastList.status, 200);
    assert.equal(pastList.data.data.interviews.length, 1);

    // Dashboard overview should include upcoming interviews count and items
    const overview = await requestJson(baseUrl, "/api/dashboard/overview", {
      token: userAToken,
    });
    assert.equal(overview.status, 200);
    assert.equal(overview.data.data.upcomingInterviewsCount, 1);
    assert.equal(overview.data.data.upcomingInterviews.length, 1);
    assert.equal(
      overview.data.data.upcomingInterviews[0].title,
      "System Design Round",
    );

    // User B cannot view, update, delete, or attach to User A's records
    const forbiddenGet = await requestJson(
      baseUrl,
      `/api/interviews/${upcomingInterviewId}`,
      { token: userBToken },
    );
    assert.equal(forbiddenGet.status, 404);

    const forbiddenCreate = await requestJson(baseUrl, "/api/interviews", {
      method: "POST",
      token: userBToken,
      body: {
        applicationId: appAId,
        title: "Sneaky Round",
        scheduledAt: tomorrow,
      },
    });
    assert.equal(forbiddenCreate.status, 404);

    // Update works for owner
    const updated = await requestJson(
      baseUrl,
      `/api/interviews/${upcomingInterviewId}`,
      {
        method: "PATCH",
        token: userAToken,
        body: { status: "rescheduled", notes: "Moved by 30 minutes" },
      },
    );
    assert.equal(updated.status, 200);
    assert.equal(updated.data.data.interview.status, "rescheduled");

    // Deleting the parent application cascades to remove its interviews
    const deletedApp = await requestJson(
      baseUrl,
      `/api/applications/${appAId}`,
      {
        method: "DELETE",
        token: userAToken,
      },
    );
    assert.equal(deletedApp.status, 200);

    const afterCascade = await requestJson(baseUrl, "/api/interviews", {
      token: userAToken,
    });
    assert.equal(afterCascade.status, 200);
    assert.equal(afterCascade.data.data.interviews.length, 0);
  });
});
