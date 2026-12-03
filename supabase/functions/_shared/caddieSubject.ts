// Compare separately reported visual evidence to the pose overlay. Roboflow
// supplies only one body per frame, not competing tracks. We can verify an
// isolated golfer, but cannot reconstruct their pose if it chose a bystander.
const TORSO = ["left_shoulder", "right_shoulder", "left_hip", "right_hip"] as const;

export function verifyIsolatedSwingSubject(
  band: unknown,
  width: number | undefined,
  window: { start: number; end: number } | undefined,
  frames: readonly { timestamp_seconds: number; keypoints: Record<string, { x: number }> }[],
): boolean {
  if (!width || !Number.isFinite(width) || width < 1 || !band || typeof band !== "object") return false;
  const { left, right } = band as Record<string, unknown>;
  // This is a narrow, static band of the displayed picture, in percent.
  // Never accept a band wide enough to include most of the screen.
  if (typeof left !== "number" || typeof right !== "number" || !Number.isFinite(left) || !Number.isFinite(right) ||
      left < 0 || right > 100 || right <= left || right - left > 45) return false;
  if (!window || !Number.isFinite(window.start) || !Number.isFinite(window.end) || window.end - window.start < 0.45) return false;
  const complete = new Set<number>();
  for (const frame of frames) {
    if (!Number.isFinite(frame.timestamp_seconds)) return false;
    for (const name of TORSO) {
      const point = frame.keypoints[name];
      if (!point) return false;
      const x = point.x / width * 100;
      if (!Number.isFinite(x) || x < left || x > right) return false;
    }
    complete.add(frame.timestamp_seconds);
  }
  // Require agreement across the sampled clip, not just an early burst.
  // At 8fps, permit short detector gaps but never a missing section.
  const observed = [...complete].sort((a, b) => a - b);
  const last = observed.at(-1) ?? -Infinity;
  return observed.length >= 3 && last - observed[0] >= 0.45 &&
    observed[0] - window.start <= 0.25 && window.end - last <= 0.25 &&
    observed.every((time, i) => i === 0 || time - observed[i - 1] <= 0.45);
}
