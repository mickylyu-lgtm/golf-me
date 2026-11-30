import assert from "node:assert/strict";
import test from "node:test";
import { formatRoundTimeLabel } from "../src/lib/roundDisplayTime.ts";

test("round cards show explicit minutes and a day period in US English", () => {
  assert.equal(formatRoundTimeLabel("11", "en-US"), "11:00 AM");
  assert.equal(formatRoundTimeLabel("11am", "en-US"), "11:00 AM");
  assert.equal(formatRoundTimeLabel("11", "en"), "11:00 AM");
  assert.equal(formatRoundTimeLabel("12 PM", "en-US"), "12:00 PM");
  assert.equal(formatRoundTimeLabel("14:05", "en-US"), "2:05 PM");
  assert.equal(formatRoundTimeLabel("00:00", "en-US"), "12:00 AM");
  assert.equal(formatRoundTimeLabel("14:05", "es-ES"), "14:05");
});

test("free-text and ambiguous legacy labels are not reinterpreted", () => {
  for (const value of ["TBD","Evening","7","12","5:30–6:00","24:00","11:65"]) {
    assert.equal(formatRoundTimeLabel(value, "en-US"), value);
  }
});
