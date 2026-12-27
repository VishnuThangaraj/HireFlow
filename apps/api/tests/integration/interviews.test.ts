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

describe("Interviews & Assessments API Integration", () => {
  let server: http.Server;
  let baseUrl: string;
  let userAToken = "";
  let userBToken = "";
  let appAId = "";
  let wishlistAppId = "";
  let rejectedAppId = "";
  let ghostedAppId = "";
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

    const makeApp = async (company: string, status: string) => {
      const res = await requestJson(baseUrl, "/api/applications", {
        method: "POST",
        token: userAToken,
        body: {
          company,
          jobTitle: "Backend Engineer",
          location: "Remote",
          workType: "remote",
          source: "LinkedIn",
          status,
        },
      });
      return res.data.data.application.id as string;
    };

    appAId = await makeApp("Stripe", "applied");
    wishlistAppId = await makeApp("WishlistCo", "wishlist");
    rejectedAppId = await makeApp("RejectedCo", "rejected");
    ghostedAppId = await makeApp("GhostedCo", "ghosted");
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

  it("blocks scheduling for wishlist, rejected, and ghosted applications", async () => {
    const tomorrow = new Date(Date.now() + 86400_000).toISOString();

    for (const blockedId of [wishlistAppId, rejectedAppId, ghostedAppId]) {
      const res = await requestJson(baseUrl, "/api/interviews", {
        method: "POST",
        token: userAToken,
        body: {
          applicationId: blockedId,
          title: "Should Fail",
          scheduledAt: tomorrow,
        },
      });
      assert.equal(res.status, 400);
    }
  });

  it("auto-updates application status, manages interviews & assessments together, isolates users, and cascades deletes", async () => {
    const tomorrow = new Date(Date.now() + 86400_000).toISOString();
    const dayAfter = new Date(Date.now() + 2 * 86400_000).toISOString();
    const yesterday = new Date(Date.now() - 86400_000).toISOString();

    // 1. Add assessment to an 'applied' application -> auto-advances to 'screening'
    const createdAssessment = await requestJson(baseUrl, "/api/interviews", {
      method: "POST",
      token: userAToken,
      body: {
        applicationId: appAId,
        eventType: "assessment",
        title: "HackerRank Challenge",
        roundType: "coding_test",
        scheduledAt: tomorrow,
        durationMinutes: 90,
        platform: "HackerRank",
        assessmentLink: "https://www.hackerrank.com/challenges",
      },
    });
    assert.equal(createdAssessment.status, 201);
    assert.equal(
      createdAssessment.data.data.interview.application.status,
      "screening",
    );

    // 2. Schedule technical interview -> auto-advances from 'screening' to 'round_1'
    const createdInterview = await requestJson(baseUrl, "/api/interviews", {
      method: "POST",
      token: userAToken,
      body: {
        applicationId: appAId,
        eventType: "interview",
        title: "Technical Round 1",
        roundType: "technical",
        scheduledAt: dayAfter,
        durationMinutes: 60,
        mode: "video",
        meetingLink: "https://meet.google.com/test-room",
        interviewer: "Priya Nair",
      },
    });
    assert.equal(createdInterview.status, 201);
    upcomingInterviewId = createdInterview.data.data.interview.id;
    assert.equal(
      createdInterview.data.data.interview.application.status,
      "round_1",
    );

    // Check statusHistory recorded both automatic transitions
    const appDetail = await requestJson(
      baseUrl,
      `/api/applications/${appAId}`,
      { token: userAToken },
    );
    assert.equal(appDetail.data.data.application.status, "round_1");
    assert.equal(appDetail.data.data.application.statusHistory.length, 3);

    // 3. Past completed interview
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

    // Upcoming list includes both assessment & interview
    const upcomingList = await requestJson(
      baseUrl,
      "/api/interviews?scope=upcoming",
      { token: userAToken },
    );
    assert.equal(upcomingList.status, 200);
    assert.equal(upcomingList.data.data.interviews.length, 2);

    // Filter by eventType=assessment
    const assessmentsOnly = await requestJson(
      baseUrl,
      "/api/interviews?scope=upcoming&eventType=assessment",
      { token: userAToken },
    );
    assert.equal(assessmentsOnly.status, 200);
    assert.equal(assessmentsOnly.data.data.interviews.length, 1);
    assert.equal(
      assessmentsOnly.data.data.interviews[0].eventType,
      "assessment",
    );

    // Dashboard overview counts both upcoming items
    const overview = await requestJson(baseUrl, "/api/dashboard/overview", {
      token: userAToken,
    });
    assert.equal(overview.status, 200);
    assert.equal(overview.data.data.upcomingInterviewsCount, 2);

    // User B isolation
    const forbiddenGet = await requestJson(
      baseUrl,
      `/api/interviews/${upcomingInterviewId}`,
      { token: userBToken },
    );
    assert.equal(forbiddenGet.status, 404);

    // Re-linking to a rejected application is blocked
    const badRelink = await requestJson(
      baseUrl,
      `/api/interviews/${upcomingInterviewId}`,
      {
        method: "PATCH",
        token: userAToken,
        body: { applicationId: rejectedAppId },
      },
    );
    assert.equal(badRelink.status, 400);

    // Cascade delete on parent application removal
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
