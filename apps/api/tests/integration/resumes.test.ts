import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { Readable } from "node:stream";
import { after, before, describe, it } from "node:test";
import type { UploadApiResponse } from "cloudinary";
import app from "../../src/app.js";
import { connectDatabase, disconnectDatabase } from "../../src/config/database.js";
import env from "../../src/config/env.js";
import { ApplicationModel } from "../../src/modules/applications/application.model.js";
import { UserModel } from "../../src/modules/auth/user.model.js";
import { ResumeModel } from "../../src/modules/resumes/resume.model.js";
import {
  deleteResume,
  getResumeFileStream,
  listResumes,
  renameResume,
  uploadResume,
  type ResumeCloudGateway,
} from "../../src/modules/resumes/resumes.service.js";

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

describe("Resumes Management & Application Linking", () => {
  let server: http.Server;
  let baseUrl: string;

  let userAId = "";
  let userAToken = "";
  let userBId = "";
  let userBToken = "";

  const deletedPublicIds: string[] = [];

  const fakeCloudGateway: ResumeCloudGateway = {
    async upload(buffer, options) {
      const publicId = `portfolio/resumes/${Date.now()}_${options.filename_override || "resume.pdf"}`;
      return {
        public_id: publicId,
        asset_id: "asset_test_123",
        resource_type: "raw",
        type: "upload",
        version: 1,
        bytes: buffer.length,
        secure_url: `https://res.cloudinary.com/demo/raw/upload/v1/${publicId}`,
      } as UploadApiResponse;
    },
    async remove(publicId) {
      deletedPublicIds.push(publicId);
    },
    async fetchStream() {
      return {
        stream: Readable.from([Buffer.from("%PDF-1.4\n%MockPDF")]),
        contentLength: 17,
        contentType: "application/pdf",
      };
    },
  };

  before(async () => {
    await connectDatabase(getTestMongoUri());
    await Promise.all([
      UserModel.deleteMany({}),
      ApplicationModel.deleteMany({}),
      ResumeModel.deleteMany({}),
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
        name: "Resume Owner",
        email: "resume-a@example.com",
        password: "Password123!",
      },
    });
    userAToken = regA.data.data.token;
    userAId = regA.data.data.user.id;

    const regB = await requestJson(baseUrl, "/api/auth/register", {
      method: "POST",
      body: {
        name: "Other User",
        email: "resume-b@example.com",
        password: "Password123!",
      },
    });
    userBToken = regB.data.data.token;
    userBId = regB.data.data.user.id;
  });

  after(async () => {
    await Promise.all([
      UserModel.deleteMany({}),
      ApplicationModel.deleteMany({}),
      ResumeModel.deleteMany({}),
    ]);
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await disconnectDatabase();
  });

  it("rejects unsupported file uploads and missing files via HTTP", async () => {
    const emptyRes = await fetch(`${baseUrl}/api/resumes`, {
      method: "POST",
      headers: { Authorization: `Bearer ${userAToken}` },
      body: new FormData(),
    });
    assert.equal(emptyRes.status, 400);

    const badForm = new FormData();
    badForm.append(
      "file",
      new Blob(["#!/bin/sh\necho hi"], { type: "application/x-sh" }),
      "script.sh",
    );
    const badRes = await fetch(`${baseUrl}/api/resumes`, {
      method: "POST",
      headers: { Authorization: `Bearer ${userAToken}` },
      body: badForm,
    });
    assert.equal(badRes.status, 400);
  });

  it("uploads, lists, renames, links to jobs, blocks delete while in use, and deletes after unlink", async () => {
    const mockFile = {
      originalname: "Vishnu_Frontend_2026.pdf",
      mimetype: "application/pdf",
      size: 1024,
      buffer: Buffer.from("%PDF-1.4\n%Mock Resume Content"),
    } as Express.Multer.File;

    const uploaded = await uploadResume(
      userAId,
      mockFile,
      undefined,
      fakeCloudGateway,
    );
    assert.equal(uploaded.name, "Vishnu_Frontend_2026");
    assert.equal(uploaded.format, "pdf");
    assert.equal(uploaded.usageCount, 0);

    // Rename via HTTP PATCH
    const renameRes = await requestJson(
      baseUrl,
      `/api/resumes/${uploaded.id}`,
      {
        method: "PATCH",
        token: userAToken,
        body: { name: "Frontend Staff Resume" },
      },
    );
    assert.equal(renameRes.status, 200);
    assert.equal(renameRes.data.data.resume.name, "Frontend Staff Resume");

    // Empty rename fails validation
    const badRename = await requestJson(
      baseUrl,
      `/api/resumes/${uploaded.id}`,
      {
        method: "PATCH",
        token: userAToken,
        body: { name: "   " },
      },
    );
    assert.equal(badRename.status, 400);

    // Create job application linked to this resume
    const createAppRes = await requestJson(baseUrl, "/api/applications", {
      method: "POST",
      token: userAToken,
      body: {
        company: "Stripe",
        jobTitle: "Frontend Engineer",
        location: "Remote",
        workType: "remote",
        source: "Careers page",
        resumeId: uploaded.id,
      },
    });
    assert.equal(createAppRes.status, 201);
    const appId = createAppRes.data.data.application.id;
    assert.equal(createAppRes.data.data.application.resumeId, uploaded.id);
    assert.equal(
      createAppRes.data.data.application.resume.name,
      "Frontend Staff Resume",
    );

    // List resumes reports usageCount = 1 and linked application
    const listRes = await requestJson(baseUrl, "/api/resumes", {
      token: userAToken,
    });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.data.data.resumes.length, 1);
    assert.equal(listRes.data.data.resumes[0].usageCount, 1);
    assert.equal(
      listRes.data.data.resumes[0].linkedApplications[0].company,
      "Stripe",
    );

    // Delete via HTTP must be blocked (409) because resume is linked to a job
    const blockedDeleteRes = await requestJson(
      baseUrl,
      `/api/resumes/${uploaded.id}`,
      {
        method: "DELETE",
        token: userAToken,
      },
    );
    assert.equal(blockedDeleteRes.status, 409);

    // User B cannot rename, delete, or attach User A's resume
    const hijackRename = await requestJson(
      baseUrl,
      `/api/resumes/${uploaded.id}`,
      {
        method: "PATCH",
        token: userBToken,
        body: { name: "Stolen" },
      },
    );
    assert.equal(hijackRename.status, 404);

    const hijackAttach = await requestJson(baseUrl, "/api/applications", {
      method: "POST",
      token: userBToken,
      body: {
        company: "Evil Corp",
        jobTitle: "Spy",
        location: "Remote",
        workType: "remote",
        source: "Other",
        resumeId: uploaded.id,
      },
    });
    assert.equal(hijackAttach.status, 404);
    assert.equal((await listResumes(userBId)).length, 0);

    // Stream file uses renamed filename
    const fileResult = await getResumeFileStream(
      userAId,
      uploaded.id,
      fakeCloudGateway,
    );
    assert.equal(fileResult.filename, "Frontend Staff Resume.pdf");
    assert.equal(fileResult.mimeType, "application/pdf");

    // Unlink resume from application
    const unlinkRes = await requestJson(baseUrl, `/api/applications/${appId}`, {
      method: "PATCH",
      token: userAToken,
      body: { resumeId: "" },
    });
    assert.equal(unlinkRes.status, 200);
    assert.equal(unlinkRes.data.data.application.resumeId, null);
    assert.equal(unlinkRes.data.data.application.resume, null);

    // Now delete succeeds and invokes Cloudinary removal
    const deleted = await deleteResume(userAId, uploaded.id, fakeCloudGateway);
    assert.equal(deleted.id, uploaded.id);
    assert.equal(deletedPublicIds.length, 1);

    const afterDeleteList = await requestJson(baseUrl, "/api/resumes", {
      token: userAToken,
    });
    assert.equal(afterDeleteList.data.data.resumes.length, 0);

    // Verify renameResume rejects missing resume
    await assert.rejects(
      () => renameResume(userAId, uploaded.id, { name: "Ghost" }),
      { statusCode: 404 },
    );
  });
});
