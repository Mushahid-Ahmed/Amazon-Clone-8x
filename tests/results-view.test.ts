import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeResultsView, resultsGridClass } from "../lib/results-view";

test("results view preference normalizes to list or grid", () => {
  assert.equal(normalizeResultsView("grid"), "grid");
  assert.equal(normalizeResultsView("list"), "list");
  assert.equal(normalizeResultsView(undefined), "list");
  assert.equal(normalizeResultsView("GRID"), "list");
  assert.equal(normalizeResultsView(["grid"]), "list");
});

test("only grid view keeps two cards per row on phones", () => {
  const grid = resultsGridClass("grid");
  const list = resultsGridClass("list");
  assert.match(grid, /\bgrid-cols-2\b/);
  assert.doesNotMatch(grid, /\bgrid-cols-1\b/);
  assert.match(grid, /\blg:grid-cols-4\b/);
  assert.match(list, /\bgrid-cols-1\b/);
  assert.match(list, /\bsm:grid-cols-2\b/);
  assert.match(list, /\blg:grid-cols-4\b/);
});
