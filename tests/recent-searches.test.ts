import assert from "node:assert/strict";
import { test } from "node:test";
import {
  RECENT_SEARCH_LIMIT,
  RECENT_SEARCH_MAX_LENGTH,
  addRecentSearch,
  cleanSearchTerm,
  forgetSearch,
  readRecentSearches,
  rememberSearch,
  removeRecentSearch,
  sanitizeRecentSearches,
} from "../lib/recent-searches";

test("recent search terms are cleaned before storage", () => {
  assert.equal(cleanSearchTerm("  iPhone\n\tXR  "), "iPhone XR");
  assert.equal(cleanSearchTerm("a\u0000b\u007fc"), "a b c");
  assert.equal(cleanSearchTerm("x".repeat(RECENT_SEARCH_MAX_LENGTH + 50)).length, RECENT_SEARCH_MAX_LENGTH);
  assert.equal(cleanSearchTerm("   "), "");
});

test("recent searches stay newest-first, deduplicated and capped", () => {
  let list: string[] = [];
  for (const term of ["iPhone XR", "Motorola Edge", "iphone xr", "Samsung S8"]) {
    list = addRecentSearch(list, term);
  }
  assert.deepEqual(list, ["Samsung S8", "iphone xr", "Motorola Edge"]);
  assert.equal(addRecentSearch(list, "   ").length, 3);
  assert.deepEqual(list.slice(0, 2), ["Samsung S8", "iphone xr"]);

  let capped: string[] = [];
  for (let index = 0; index < RECENT_SEARCH_LIMIT + 4; index += 1) {
    capped = addRecentSearch(capped, `device ${index}`);
  }
  assert.equal(capped.length, RECENT_SEARCH_LIMIT);
  assert.equal(capped[0], `device ${RECENT_SEARCH_LIMIT + 3}`);
});

test("removing a recent search is case-insensitive and leaves the rest intact", () => {
  const list = ["Samsung S8", "iPhone XR", "Motorola Edge"];
  assert.deepEqual(removeRecentSearch(list, "IPHONE xr"), ["Samsung S8", "Motorola Edge"]);
  assert.deepEqual(removeRecentSearch(list, "  "), list);
  assert.deepEqual(removeRecentSearch(list, "missing"), list);
});

test("stored history is sanitized defensively", () => {
  assert.deepEqual(sanitizeRecentSearches(null), []);
  assert.deepEqual(sanitizeRecentSearches({ items: ["iPhone XR"] }), []);
  assert.deepEqual(
    sanitizeRecentSearches(["iPhone XR", 42, "", "  iphone xr  ", "Samsung\nS8"]),
    ["iPhone XR", "Samsung S8"],
  );
  const oversized = Array.from({ length: RECENT_SEARCH_LIMIT + 3 }, (_, index) => `device ${index}`);
  assert.equal(sanitizeRecentSearches(oversized).length, RECENT_SEARCH_LIMIT);
});

test("storage helpers are inert outside the browser", () => {
  assert.deepEqual(readRecentSearches(), []);
  assert.doesNotThrow(() => rememberSearch("iPhone XR"));
  assert.doesNotThrow(() => forgetSearch("iPhone XR"));
});
