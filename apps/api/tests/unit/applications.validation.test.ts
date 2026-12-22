import assert from "node:assert/strict";
import { describe, it } from "node:test";
import mongoose from "mongoose";
import {
  createApplicationSchema,
  updateApplicationSchema,
} from "../../src/modules/applications/applications.validation.js";
import { serializeApplication } from "../../src/modules/applications/applications.service.js";
import type { IApplication } from "../../src/modules/applications/application.model.js";

const baseCreatePayload = {
  company: "Acme Corp",
  jobTitle: "Full Stack Engineer",
  location: "Remote",
  workType: "remote" as const,
  source: "LinkedIn",
};

describe("applications validation and serialization with postLink", () => {
  it("defaults postLink to empty string when omitted in create payload", () => {
    const parsed = createApplicationSchema.parse(baseCreatePayload);
    assert.equal(parsed.postLink, "");
  });

  it("accepts a valid http/https postLink and rejects invalid URLs", () => {
    const valid = createApplicationSchema.parse({
      ...baseCreatePayload,
      postLink: "  https://www.linkedin.com/posts/acme-hiring-123  ",
    });
    assert.equal(
      valid.postLink,
      "https://www.linkedin.com/posts/acme-hiring-123",
    );

    const invalid = createApplicationSchema.safeParse({
      ...baseCreatePayload,
      postLink: "not-a-valid-url",
    });
    assert.equal(invalid.success, false);

    const ftpUrl = createApplicationSchema.safeParse({
      ...baseCreatePayload,
      postLink: "ftp://example.com/post",
    });
    assert.equal(ftpUrl.success, false);
  });

  it("allows updating or clearing postLink via updateApplicationSchema", () => {
    const updated = updateApplicationSchema.parse({
      postLink: "https://x.com/acme/status/123",
    });
    assert.equal(updated.postLink, "https://x.com/acme/status/123");

    const cleared = updateApplicationSchema.parse({
      postLink: "",
    });
    assert.equal(cleared.postLink, "");
  });

  it("serializes postLink in ApplicationDto", () => {
    const now = new Date();
    const mockDoc = {
      _id: new mongoose.Types.ObjectId(),
      userId: new mongoose.Types.ObjectId(),
      company: "Acme Corp",
      companyWebsite: "https://acme.example.com",
      jobTitle: "Full Stack Engineer",
      jobLink: "https://acme.example.com/careers/1",
      postLink: "https://www.linkedin.com/posts/acme-hiring-123",
      jobDescription: "",
      location: "Remote",
      workType: "remote",
      salary: "",
      source: "LinkedIn",
      appliedDate: now,
      contactPerson: "",
      notes: "",
      resumeId: null,
      status: "applied",
      statusHistory: [],
      createdAt: now,
      updatedAt: now,
    } as unknown as IApplication;

    const dto = serializeApplication(mockDoc);
    assert.equal(
      dto.postLink,
      "https://www.linkedin.com/posts/acme-hiring-123",
    );
  });
});

describe("applications validation and serialization with coverLetterLink", () => {
  it("defaults coverLetterLink to empty string when omitted in create payload", () => {
    const parsed = createApplicationSchema.parse(baseCreatePayload);
    assert.equal(parsed.coverLetterLink, "");
  });

  it("accepts a valid http/https coverLetterLink and rejects invalid URLs", () => {
    const valid = createApplicationSchema.parse({
      ...baseCreatePayload,
      coverLetterLink: "  https://docs.google.com/document/d/cover-letter-123  ",
    });
    assert.equal(
      valid.coverLetterLink,
      "https://docs.google.com/document/d/cover-letter-123",
    );

    const invalid = createApplicationSchema.safeParse({
      ...baseCreatePayload,
      coverLetterLink: "not-a-valid-url",
    });
    assert.equal(invalid.success, false);

    const ftpUrl = createApplicationSchema.safeParse({
      ...baseCreatePayload,
      coverLetterLink: "ftp://example.com/cover-letter.pdf",
    });
    assert.equal(ftpUrl.success, false);
  });

  it("allows updating or clearing coverLetterLink via updateApplicationSchema", () => {
    const updated = updateApplicationSchema.parse({
      coverLetterLink: "https://drive.google.com/file/d/cover-letter-456",
    });
    assert.equal(
      updated.coverLetterLink,
      "https://drive.google.com/file/d/cover-letter-456",
    );

    const cleared = updateApplicationSchema.parse({
      coverLetterLink: "",
    });
    assert.equal(cleared.coverLetterLink, "");
  });

  it("serializes coverLetterLink in ApplicationDto", () => {
    const now = new Date();
    const mockDoc = {
      _id: new mongoose.Types.ObjectId(),
      userId: new mongoose.Types.ObjectId(),
      company: "Acme Corp",
      companyWebsite: "https://acme.example.com",
      jobTitle: "Full Stack Engineer",
      jobLink: "https://acme.example.com/careers/1",
      postLink: "",
      coverLetterLink: "https://docs.google.com/document/d/cover-letter-123",
      jobDescription: "",
      location: "Remote",
      workType: "remote",
      salary: "",
      source: "LinkedIn",
      appliedDate: now,
      contactPerson: "",
      notes: "",
      resumeId: null,
      status: "applied",
      statusHistory: [],
      createdAt: now,
      updatedAt: now,
    } as unknown as IApplication;

    const dto = serializeApplication(mockDoc);
    assert.equal(
      dto.coverLetterLink,
      "https://docs.google.com/document/d/cover-letter-123",
    );

    const emptyDto = serializeApplication({
      ...mockDoc,
      coverLetterLink: undefined,
    } as unknown as IApplication);
    assert.equal(emptyDto.coverLetterLink, "");
  });
});
