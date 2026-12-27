import assert from "node:assert/strict";
import { describe, it } from "node:test";
import mongoose from "mongoose";
import {
  createInterviewSchema,
  listInterviewsQuerySchema,
  updateInterviewSchema,
} from "../../src/modules/interviews/interviews.validation.js";
import { serializeInterview } from "../../src/modules/interviews/interviews.service.js";
import type { IInterview } from "../../src/modules/interviews/interview.model.js";

const validAppId = new mongoose.Types.ObjectId().toString();

describe("interviews validation and serialization", () => {
  it("parses a minimal valid create payload with sensible defaults", () => {
    const futureDate = new Date(Date.now() + 86400_000).toISOString();
    const parsed = createInterviewSchema.parse({
      applicationId: validAppId,
      title: "System Design Round",
      scheduledAt: futureDate,
    });

    assert.equal(parsed.applicationId, validAppId);
    assert.equal(parsed.roundType, "technical");
    assert.equal(parsed.durationMinutes, 60);
    assert.equal(parsed.mode, "video");
    assert.equal(parsed.status, "scheduled");
    assert.equal(parsed.meetingLink, "");
    assert.equal(parsed.interviewer, "");
  });

  it("rejects invalid meetingLink URLs and invalid durations", () => {
    const futureDate = new Date(Date.now() + 86400_000).toISOString();
    const badUrl = createInterviewSchema.safeParse({
      applicationId: validAppId,
      title: "Tech Screen",
      scheduledAt: futureDate,
      meetingLink: "javascript:alert(1)",
    });
    assert.equal(badUrl.success, false);

    const shortDuration = createInterviewSchema.safeParse({
      applicationId: validAppId,
      title: "Tech Screen",
      scheduledAt: futureDate,
      durationMinutes: 2,
    });
    assert.equal(shortDuration.success, false);

    const badAppId = createInterviewSchema.safeParse({
      applicationId: "not-an-object-id",
      title: "Tech Screen",
      scheduledAt: futureDate,
    });
    assert.equal(badAppId.success, false);
  });

  it("rejects empty update payloads and allows partial updates", () => {
    assert.equal(updateInterviewSchema.safeParse({}).success, false);

    const parsed = updateInterviewSchema.parse({
      status: "completed",
      notes: "Strong discussion on caching and queues.",
    });
    assert.equal(parsed.status, "completed");
    assert.equal(parsed.notes, "Strong discussion on caching and queues.");
  });

  it("defaults list query scope to all and validates scope values", () => {
    assert.equal(listInterviewsQuerySchema.parse({}).scope, "all");
    assert.equal(
      listInterviewsQuerySchema.parse({ scope: "upcoming" }).scope,
      "upcoming",
    );
    assert.equal(
      listInterviewsQuerySchema.safeParse({ scope: "invalid" }).success,
      false,
    );
  });

  it("serializes populated interview documents cleanly", () => {
    const now = new Date();
    const appId = new mongoose.Types.ObjectId();
    const userId = new mongoose.Types.ObjectId();
    const interviewId = new mongoose.Types.ObjectId();

    const doc = {
      _id: interviewId,
      userId,
      applicationId: {
        _id: appId,
        company: "Stripe",
        companyWebsite: "https://stripe.com",
        jobTitle: "Senior Backend Engineer",
        location: "Bengaluru",
        workType: "hybrid",
        status: "round_2",
      },
      title: "System Design — Payments",
      roundType: "system_design",
      scheduledAt: now,
      durationMinutes: 60,
      mode: "video",
      meetingLink: "https://meet.google.com/abc-defg-hij",
      location: "",
      interviewer: "Priya Nair",
      notes: "Review idempotency patterns",
      status: "scheduled",
      createdAt: now,
      updatedAt: now,
    } as unknown as IInterview;

    const dto = serializeInterview(doc);
    assert.equal(dto.id, interviewId.toString());
    assert.equal(dto.applicationId, appId.toString());
    assert.equal(dto.application?.company, "Stripe");
    assert.equal(dto.application?.jobTitle, "Senior Backend Engineer");
    assert.equal(dto.roundType, "system_design");
    assert.equal(dto.meetingLink, "https://meet.google.com/abc-defg-hij");
  });
});
