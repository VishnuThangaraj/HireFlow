import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";
import app from "../../src/app.js";
import env from "../../src/config/env.js";
import { connectDatabase, disconnectDatabase } from "../../src/config/database.js";
import { UserModel } from "../../src/modules/auth/user.model.js";
import { ApplicationModel } from "../../src/modules/applications/application.model.js";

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
    cookie?: string;
  } = {},
) {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.cookie) {
    headers.Cookie = options.cookie;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await res.json()) as Record<string, any>;
  const setCookie = res.headers.get("set-cookie");
  return { status: res.status, data, setCookie };
}

describe("HireFlow API Integration & Multi-User Isolation", () => {
  let server: http.Server;
  let baseUrl: string;

  let userAToken = "";
  let userACookie = "";
  let userBToken = "";
  let appA1Id = "";
  let appA2Id = "";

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
    await Promise.all([
      UserModel.deleteMany({}),
      ApplicationModel.deleteMany({}),
    ]);
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await disconnectDatabase();
  });

  it("responds to /api/health", async () => {
    const res = await requestJson(baseUrl, "/api/health");
    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
  });

  it("registers, rejects duplicate email, logs in, fetches /me, and logs out", async () => {
    const reg = await requestJson(baseUrl, "/api/auth/register", {
      method: "POST",
      body: {
        name: "Alice Candidate",
        email: "alice@example.com",
        password: "Password123!",
      },
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.success, true);
    assert.equal(reg.data.data.user.role, "user");
    assert.ok(reg.data.data.token);
    assert.ok(reg.setCookie?.includes("hireflow_token="));

    userAToken = reg.data.data.token;
    userACookie = reg.setCookie!.split(";")[0];

    const dup = await requestJson(baseUrl, "/api/auth/register", {
      method: "POST",
      body: {
        name: "Alice Clone",
        email: "ALICE@example.com",
        password: "Password123!",
      },
    });
    assert.equal(dup.status, 409);

    const badLogin = await requestJson(baseUrl, "/api/auth/login", {
      method: "POST",
      body: {
        email: "alice@example.com",
        password: "WrongPassword",
      },
    });
    assert.equal(badLogin.status, 401);

    const meCookie = await requestJson(baseUrl, "/api/auth/me", {
      cookie: userACookie,
    });
    assert.equal(meCookie.status, 200);
    assert.equal(meCookie.data.data.user.email, "alice@example.com");

    const unauth = await requestJson(baseUrl, "/api/auth/me");
    assert.equal(unauth.status, 401);

    const out = await requestJson(baseUrl, "/api/auth/logout", {
      method: "POST",
      cookie: userACookie,
    });
    assert.equal(out.status, 200);
  });

  it("creates applications with initial status history and validates input", async () => {
    const invalid = await requestJson(baseUrl, "/api/applications", {
      method: "POST",
      token: userAToken,
      body: {
        company: "",
        jobTitle: "Engineer",
        jobLink: "not-a-url",
        postLink: "also-not-a-url",
        coverLetterLink: "invalid-cover-letter-url",
        location: "Remote",
        workType: "remote",
        source: "LinkedIn",
      },
    });
    assert.equal(invalid.status, 400);
    assert.equal(invalid.data.success, false);

    const create1 = await requestJson(baseUrl, "/api/applications", {
      method: "POST",
      token: userAToken,
      body: {
        company: "Acme Labs",
        companyWebsite: "https://acme.example.com",
        jobTitle: "Senior Frontend Engineer",
        jobLink: "https://acme.example.com/jobs/1",
        postLink: "https://linkedin.com/posts/acme-hiring-1",
        coverLetterLink: "https://docs.google.com/document/d/acme-cover",
        jobDescription: "Build scalable React and TypeScript interfaces.",
        location: "Bengaluru, IN",
        workType: "hybrid",
        salary: "₹30L - ₹38L",
        source: "LinkedIn",
        appliedDate: "2026-12-01",
        contactPerson: "Priya Recruiter",
        notes: "Strong React + TypeScript fit",
        status: "applied",
      },
    });
    assert.equal(create1.status, 201);
    appA1Id = create1.data.data.application.id;
    assert.equal(
      create1.data.data.application.companyWebsite,
      "https://acme.example.com",
    );
    assert.equal(
      create1.data.data.application.postLink,
      "https://linkedin.com/posts/acme-hiring-1",
    );
    assert.equal(
      create1.data.data.application.coverLetterLink,
      "https://docs.google.com/document/d/acme-cover",
    );
    assert.equal(
      create1.data.data.application.jobDescription,
      "Build scalable React and TypeScript interfaces.",
    );
    assert.equal(create1.data.data.application.statusHistory.length, 1);
    assert.equal(create1.data.data.application.statusHistory[0].fromStatus, null);
    assert.equal(create1.data.data.application.statusHistory[0].toStatus, "applied");

    const create2 = await requestJson(baseUrl, "/api/applications", {
      method: "POST",
      token: userAToken,
      body: {
        company: "Northstar AI",
        jobTitle: "Full-Stack Developer",
        location: "Remote",
        workType: "remote",
        source: "Referral",
        appliedDate: "2026-12-04",
        status: "wishlist",
      },
    });
    assert.equal(create2.status, 201);
    appA2Id = create2.data.data.application.id;
  });

  it("records every status transition with notes and timestamps", async () => {
    const move1 = await requestJson(
      baseUrl,
      `/api/applications/${appA1Id}/status`,
      {
        method: "PATCH",
        token: userAToken,
        body: {
          status: "screening",
          note: "Recruiter call scheduled for Dec 8",
        },
      },
    );
    assert.equal(move1.status, 200);
    assert.equal(move1.data.data.application.status, "screening");
    assert.equal(move1.data.data.application.statusHistory.length, 2);

    const moveSame = await requestJson(
      baseUrl,
      `/api/applications/${appA1Id}/status`,
      {
        method: "PATCH",
        token: userAToken,
        body: { status: "screening" },
      },
    );
    assert.equal(moveSame.status, 400);

    const move2 = await requestJson(baseUrl, `/api/applications/${appA1Id}`, {
      method: "PATCH",
      token: userAToken,
      body: {
        status: "round_1",
        statusNote: "Passed screen, tech round booked",
        postLink: "https://linkedin.com/posts/acme-hiring-updated",
        coverLetterLink: "https://docs.google.com/document/d/acme-cover-v2",
      },
    });
    assert.equal(move2.status, 200);
    assert.equal(
      move2.data.data.application.postLink,
      "https://linkedin.com/posts/acme-hiring-updated",
    );
    assert.equal(
      move2.data.data.application.coverLetterLink,
      "https://docs.google.com/document/d/acme-cover-v2",
    );
    assert.equal(move2.data.data.application.status, "round_1");
    assert.equal(move2.data.data.application.statusHistory.length, 3);
    assert.equal(
      move2.data.data.application.statusHistory[0].fromStatus,
      "screening",
    );
    assert.equal(
      move2.data.data.application.statusHistory[0].toStatus,
      "round_1",
    );

    const moveGhosted = await requestJson(
      baseUrl,
      `/api/applications/${appA2Id}/status`,
      {
        method: "PATCH",
        token: userAToken,
        body: {
          status: "ghosted",
          note: "No response after 2 follow-ups",
        },
      },
    );
    assert.equal(moveGhosted.status, 200);
    assert.equal(moveGhosted.data.data.application.status, "ghosted");
  });

  it("supports search, filters, sorting, and dashboard overview", async () => {
    const searchRes = await requestJson(
      baseUrl,
      "/api/applications?search=Acme&workType=hybrid&status=round_1",
      { token: userAToken },
    );
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.data.data.applications.length, 1);
    assert.equal(searchRes.data.data.applications[0].company, "Acme Labs");

    const dash = await requestJson(baseUrl, "/api/dashboard/overview", {
      token: userAToken,
    });
    assert.equal(dash.status, 200);
    assert.equal(dash.data.data.totalApplications, 2);
    assert.equal(dash.data.data.activeApplications, 1);
    assert.equal(dash.data.data.submittedApplications, 2);
    assert.equal(dash.data.data.responseRate, 50);
    assert.equal(dash.data.data.interviewRate, 50);
    assert.ok(dash.data.data.recentActivity.length >= 4);
  });

  it("enforces strict data isolation between separate user accounts", async () => {
    const regB = await requestJson(baseUrl, "/api/auth/register", {
      method: "POST",
      body: {
        name: "Bob User",
        email: "bob@example.com",
        password: "Password123!",
      },
    });
    assert.equal(regB.status, 201);
    userBToken = regB.data.data.token;

    const listB = await requestJson(baseUrl, "/api/applications", {
      token: userBToken,
    });
    assert.equal(listB.status, 200);
    assert.equal(listB.data.data.applications.length, 0);

    const dashB = await requestJson(baseUrl, "/api/dashboard/overview", {
      token: userBToken,
    });
    assert.equal(dashB.status, 200);
    assert.equal(dashB.data.data.totalApplications, 0);

    const getAFromB = await requestJson(
      baseUrl,
      `/api/applications/${appA1Id}`,
      { token: userBToken },
    );
    assert.equal(getAFromB.status, 404);

    const patchAFromB = await requestJson(
      baseUrl,
      `/api/applications/${appA1Id}`,
      {
        method: "PATCH",
        token: userBToken,
        body: { company: "Hijacked" },
      },
    );
    assert.equal(patchAFromB.status, 404);

    const statusAFromB = await requestJson(
      baseUrl,
      `/api/applications/${appA1Id}/status`,
      {
        method: "PATCH",
        token: userBToken,
        body: { status: "rejected" },
      },
    );
    assert.equal(statusAFromB.status, 404);

    const deleteAFromB = await requestJson(
      baseUrl,
      `/api/applications/${appA1Id}`,
      { method: "DELETE", token: userBToken },
    );
    assert.equal(deleteAFromB.status, 404);

    // Owner A can still access and delete their own application
    const deleteA2 = await requestJson(
      baseUrl,
      `/api/applications/${appA2Id}`,
      { method: "DELETE", token: userAToken },
    );
    assert.equal(deleteA2.status, 200);
    assert.ok(mongoose.isValidObjectId(appA1Id));
  });

  it("updates user profile name/email and changes password securely", async () => {
    // Reject changing email to one already taken by user B
    const conflict = await requestJson(baseUrl, "/api/auth/me", {
      method: "PATCH",
      token: userAToken,
      body: { name: "Alice Updated", email: "bob@example.com" },
    });
    assert.equal(conflict.status, 409);

    // Update name and email
    const updated = await requestJson(baseUrl, "/api/auth/me", {
      method: "PATCH",
      token: userAToken,
      body: { name: "Alice Updated", email: "alice.new@example.com" },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.data.user.name, "Alice Updated");
    assert.equal(updated.data.data.user.email, "alice.new@example.com");
    assert.ok(updated.data.data.token);
    assert.ok(updated.setCookie?.includes("hireflow_token="));
    userAToken = updated.data.data.token;

    // Reject wrong current password
    const wrongCurrent = await requestJson(baseUrl, "/api/auth/me/password", {
      method: "PATCH",
      token: userAToken,
      body: {
        currentPassword: "WrongPassword123!",
        newPassword: "NewPassword456!",
      },
    });
    assert.equal(wrongCurrent.status, 400);

    // Change password successfully
    const changed = await requestJson(baseUrl, "/api/auth/me/password", {
      method: "PATCH",
      token: userAToken,
      body: {
        currentPassword: "Password123!",
        newPassword: "NewPassword456!",
      },
    });
    assert.equal(changed.status, 200);

    // Old password no longer works; new password signs in
    const oldLogin = await requestJson(baseUrl, "/api/auth/login", {
      method: "POST",
      body: {
        email: "alice.new@example.com",
        password: "Password123!",
      },
    });
    assert.equal(oldLogin.status, 401);

    const newLogin = await requestJson(baseUrl, "/api/auth/login", {
      method: "POST",
      body: {
        email: "alice.new@example.com",
        password: "NewPassword456!",
      },
    });
    assert.equal(newLogin.status, 200);
    assert.equal(newLogin.data.data.user.name, "Alice Updated");
  });
});
