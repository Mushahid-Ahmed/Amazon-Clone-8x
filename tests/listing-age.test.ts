import assert from "node:assert/strict";
import { test } from "node:test";
import { formatListingAge } from "../lib/marketplace";

const now = Date.parse("2026-12-07T12:00:00Z");
const daysAgo = (days: number) => new Date(now - days * 86_400_000).toISOString();

test("listing age labels stay honest across unit boundaries", () => {
  assert.equal(formatListingAge(daysAgo(0), now), "today");
  assert.equal(formatListingAge(daysAgo(1), now), "yesterday");
  assert.equal(formatListingAge(daysAgo(29), now), "29 days ago");
  assert.equal(formatListingAge(daysAgo(30), now), "1 month ago");
  assert.equal(formatListingAge(daysAgo(59), now), "1 month ago");
  assert.equal(formatListingAge(daysAgo(60), now), "2 months ago");
  assert.equal(formatListingAge(daysAgo(364), now), "12 months ago");
  assert.equal(formatListingAge(daysAgo(365), now), "1 year ago");
  assert.equal(formatListingAge(daysAgo(800), now), "2 years ago");
  assert.equal(formatListingAge(new Date(now + 86_400_000).toISOString(), now), "today");
});
