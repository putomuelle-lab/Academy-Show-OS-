import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeCourseProgress } from "./progress-schema.mjs";

test("keeps unique lesson keys for valid course identifiers", () => {
  assert.deepEqual(sanitizeCourseProgress({
    "led-core": ["0-0", "0-1", "0-1", "4-2"]
  }), { "led-core": ["0-0", "0-1", "4-2"] });
});

test("rejects malformed course identifiers, non-array values and invalid lesson keys", () => {
  assert.deepEqual(sanitizeCourseProgress({
    "../users": ["0-0"],
    "novastar": { completed: true },
    "aquilon": ["0-0", "../1", "1-x", 42, null]
  }), { aquilon: ["0-0"] });
});

test("caps the number of courses and lessons stored per course", () => {
  const input = Object.fromEntries(Array.from({ length: 120 }, (_, i) => ["course" + i, Array.from({ length: 250 }, (_, j) => Math.floor(j / 100) + "-" + (j % 100))]));
  const result = sanitizeCourseProgress(input);
  assert.equal(Object.keys(result).length, 100);
  assert.equal(result.course0.length, 200);
});

test("returns an empty object for malformed top-level data", () => {
  assert.deepEqual(sanitizeCourseProgress(null), {});
  assert.deepEqual(sanitizeCourseProgress([]), {});
  assert.deepEqual(sanitizeCourseProgress("invalid"), {});
});
