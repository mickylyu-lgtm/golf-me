import { test } from "node:test";
import { equal } from "node:assert/strict";
import { verifyIsolatedSwingSubject as verifySubject } from "./caddieSubject.ts";

const frame = (x: number, time: number) => ({
  timestamp_seconds: time,
  keypoints: { left_shoulder: { x }, right_shoulder: { x: x + 20 }, left_hip: { x }, right_hip: { x: x + 20 } },
});
const window = { start: 0, end: 1 };
const verify = (band: unknown, width: number | undefined, frames: Parameters<typeof verifySubject>[3]) => verifySubject(band, width, window, frames);
const band = { left: 35, right: 60 };
const match = [frame(440, 0.2), frame(480, 0.5), frame(460, 0.9)];

test("matches a golfer inside a narrow band with a bystander outside", () => equal(verify(band, 1000, match), true));
test("rejects the reported pattern: caddie on right, golfer near center", () => equal(verify(band, 1000, match.map(f => frame(820, f.timestamp_seconds))), false));
test("rejects a single detected switch, including a partial torso", () => {
  equal(verify(band, 1000, [...match, frame(830, 0.6)]), false);
  equal(verify(band, 1000, [...match, { timestamp_seconds: 0.6, keypoints: { left_hip: { x: 830 } } }]), false);
});
test("fails closed on missing or broad location, unknown size, or insufficient temporal support", () => {
  for (const invalid of [null, { left: 0, right: 100 }, { left: 35, right: Infinity }, { left: 60, right: 30 }, { left: -1, right: 30 }]) {
    equal(verify(invalid, 1000, match), false);
  }
  equal(verify(band, undefined, match), false);
  equal(verify(band, 1000, match.slice(0, 2)), false);
  equal(verify(band, 1000, match.map(f => ({ ...f, timestamp_seconds: 0.5 }))), false);
});

test("rejects early matching torso points followed by incomplete evidence", () => {
  const early = [frame(440, 0), frame(480, 0.25), frame(460, 0.5)];
  equal(verify(band, 1000, [...early, { timestamp_seconds: 0.75, keypoints: {} }, { timestamp_seconds: 1, keypoints: {} }]), false);
  equal(verify(band, 1000, early), false);
  equal(verifySubject(band, 1000, { start: 0, end: 2 }, [...early, frame(460, 2)]), false);
});
