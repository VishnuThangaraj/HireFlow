import assert from "node:assert/strict";
import { describe, it } from "node:test";
import mongoose from "mongoose";
import {
  getSuggestedApplicationStatus,
  isApplicationSchedulable,
} from "@hireflow/shared";
import {
  createInterviewSchema,
  listInterviewsQuerySchema,
  updateInterviewSchema,
} from "../../src/modules/interviews/interviews.validation.js";
import { serializeInterview } from "../../src/modules/interviews/interviews.service.js";
import type { IInterview } from "../../src/modules/interviews/interview.model.js";

const validAppId = new mongoose.Types.ObjectId().toString();

describe("interviews & assessments validation and serialization", () => {
  it("parses a minimal valid interview create payload with sensible defaults", () => {
    const futureDate = new Date(Date.now() + 86400_000).toISOString();
    const parsed = createInterviewSchema.parse({
      applicationId: validAppId,
      title: "System Design Round",
      scheduledAt: futureDate,
    });

    assert.equal(parsed.applicationId, validAppId);
    assert.equal(parsed.eventType, "interview");
    assert.equal(parsed.roundType, "technical");
    assert.equal(parsed.durationMinutes, 60);
    assert.equal(parsed.mode, "video");
    assert.equal(parsed.status, "scheduled");
    assert.equal(parsed.meetingLink, "");
    assert.equal(parsed.assessmentLink, "");
    assert.equal(parsed.platform, "");
    assert.equal(parsed.interviewer, "");
  });

  it("parses an assessment payload with platform and assessmentLink", () => {
    const futureDate = new Date(Date.now() + 86400_000).toISOString();
    const parsed = createInterviewSchema.parse({
      applicationId: validAppId,
      eventType: "assessment",
      title: "HackerRank Backend Challenge",
      roundType: "coding_test",
      scheduledAt: futureDate,
      durationMinutes: 90,
      platform: "HackerRank",
      assessmentLink: "https://www.hackerrank.com/test/abc",
      applicationStatus: "screening",
    });

    assert.equal(parsed.eventType, "assessment");
    assert.equal(parsed.roundType, "coding_test");
    assert.equal(parsed.platform, "HackerRank");
    assert.equal(parsed.assessmentLink, "https://www.hackerrank.com/test/abc");
    assert.equal(parsed.applicationStatus, "screening");
  });

  it("rejects invalid links, durations, and ObjectIds", () => {
    const futureDate = new Date(Date.now() + 86400_000).toISOString();
    const badMeetingUrl = createInterviewSchema.safeParse({
      applicationId: validAppId,
      title: "Tech Screen",
      scheduledAt: futureDate,
      meetingLink: "javascript:alert(1)",
    });
    assert.equal(badMeetingUrl.success, false);

    const badAssessmentUrl = createInterviewSchema.safeParse({
      applicationId: validAppId,
      eventType: "assessment",
      title: "Coding Test",
      scheduledAt: futureDate,
      assessmentLink: "ftp://example.com/test",
    });
    assert.equal(badAssessmentUrl.success, false);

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

  it("rejects empty update payloads and allows assessment status updates", () => {
    assert.equal(updateInterviewSchema.safeParse({}).success, false);

    const parsed = updateInterviewSchema.parse({
      status: "submitted",
      notes: "Submitted repo link before deadline.",
    });
    assert.equal(parsed.status, "submitted");
    assert.equal(parsed.notes, "Submitted repo link before deadline.");
  });

  it("defaults list query scope to all and validates eventType and scope", () => {
    assert.equal(listInterviewsQuerySchema.parse({}).scope, "all");
    assert.equal(
      listInterviewsQuerySchema.parse({
        scope: "upcoming",
        eventType: "assessment",
      }).eventType,
      "assessment",
    );
    assert.equal(
      listInterviewsQuerySchema.safeParse({ eventType: "invalid" }).success,
      false,
    );
    assert.equal(
      listInterviewsQuerySchema.safeParse({ scope: "invalid" }).success,
      false,
    );
  });

  it("serializes populated interview & assessment documents cleanly", () => {
    const now = new Date();
    const appId = new mongoose.Types.ObjectId();
    const userId = new mongoose.Types.ObjectId();
    const itemId = new mongoose.Types.ObjectId();

    const doc = {
      _id: itemId,
      userId,
      applicationId: {
        _id: appId,
        company: "Cloudflare",
        companyWebsite: "https://cloudflare.com",
        jobTitle: "Systems Engineer",
        location: "Remote",
        workType: "remote",
        status: "screening",
      },
      eventType: "assessment",
      title: "Workers Coding Test",
      roundType: "coding_test",
      scheduledAt: now,
      durationMinutes: 90,
      mode: "video",
      meetingLink: "",
      location: "",
      interviewer: "",
      platform: "HackerRank",
      assessmentLink: "https://www.hackerrank.com/challenges",
      notes: "2 algorithmic tasks",
      status: "scheduled",
      createdAt: now,
      updatedAt: now,
    } as unknown as IInterview;

    const dto = serializeInterview(doc);
    assert.equal(dto.id, itemId.toString());
    assert.equal(dto.eventType, "assessment");
    assert.equal(dto.application?.company, "Cloudflare");
    assert.equal(dto.platform, "HackerRank");
    assert.equal(dto.assessmentLink, "https://www.hackerrank.com/challenges");
  });
});

describe("schedulability rules and forward status progression", () => {
  it("blocks wishlist, rejected, and ghosted applications from scheduling", () => {
    assert.equal(isApplicationSchedulable("wishlist"), false);
    assert.equal(isApplicationSchedulable("rejected"), false);
    assert.equal(isApplicationSchedulable("ghosted"), false);

    assert.equal(isApplicationSchedulable("applied"), true);
    assert.equal(isApplicationSchedulable("screening"), true);
    assert.equal(isApplicationSchedulable("round_1"), true);
    assert.equal(isApplicationSchedulable("hr_final"), true);
    assert.equal(isApplicationSchedulable("offer"), true);
  });

  it("advances application status forward without regressing", () => {
    assert.equal(
      getSuggestedApplicationStatus("applied", "assessment", "coding_test"),
      "screening",
    );
    assert.equal(
      getSuggestedApplicationStatus("applied", "interview", "technical"),
      "round_1",
    );
    assert.equal(
      getSuggestedApplicationStatus("round_1", "interview", "system_design"),
      "round_2",
    );
    assert.equal(
      getSuggestedApplicationStatus("round_2", "interview", "hr_final"),
      "hr_final",
    );
    // Should never regress from round_2 back to screening
    assert.equal(
      getSuggestedApplicationStatus("round_2", "assessment", "coding_test"),
      "round_2",
    );
    assert.equal(
      getSuggestedApplicationStatus("offer", "interview", "hr_final"),
      "offer",
    );
  });
});
