import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_KEYS,
  getStatusMeta,
  isValidApplicationStatus,
} from "@hireflow/shared";

describe("shared application status definitions", () => {
  it("exposes all 12 required statuses in pipeline order", () => {
    assert.equal(APPLICATION_STATUSES.length, 12);
    assert.deepEqual(
      APPLICATION_STATUSES.map((s) => s.label),
      [
        "Wishlist",
        "Applied",
        "Screening",
        "Round 1",
        "Round 2",
        "Round 3",
        "HR / Final round",
        "Offer",
        "Selected",
        "Rejected",
        "Ghosted",
        "Withdrawn",
      ],
    );
  });

  it("validates status keys and returns metadata", () => {
    for (const key of APPLICATION_STATUS_KEYS) {
      assert.equal(isValidApplicationStatus(key), true);
      const meta = getStatusMeta(key);
      assert.equal(meta.key, key);
      assert.ok(meta.label.length > 0);
      assert.ok(meta.badgeClass.length > 0);
    }
    assert.equal(isValidApplicationStatus("unknown_status"), false);
    assert.equal(isValidApplicationStatus(null), false);
  });
});
