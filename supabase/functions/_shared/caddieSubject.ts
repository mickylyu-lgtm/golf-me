// Compare separately reported visual evidence to the pose overlay. Roboflow
// supplies only one body per frame, not competing tracks. We can verify an
// isolated golfer, but cannot reconstruct their pose if it chose a bystander.
const TORSO = ["left_shoulder", "right_shoulder", "left_hip", "right_hip"] as const;

export function verifyIsolatedSwingSubject(
  band: unknown,
  width: number | undefined,
  frames: readonly { timestamp_seconds: number; keypoints: Record<string, { x: number }> }[],
): boolean {
  if (!width || !Number.isFinite(width) || width < 1 || !band || typeof band !== "object") return false;
  const { left, right } = band as Record<string, unknown>;
  // This is a narrow, static band of the displayed picture, in percent.
  // Never accept a band wide enough to include most of the screen.
  if (typeof left !== "number" || typeof right !== "number" || !Number.isFinite(left) || !Number.isFinite(right) ||
      left < 0 || right > 100 || right <= left || right - left > 45) return false;
  const complete = new Set<number>();
  for (const frame of frames) {
    let count = 0;
    for (const name of TORSO) {
      const point = frame.keypoints[name];
      if (!point) continue;
      const x = point.x / width * 100;
      if (!Number.isFinite(x) || x < left || x > right) return false;
      count++;
    }
    if (count === TORSO.length && Number.isFinite(frame.timestamp_seconds)) complete.add(frame.timestamp_seconds);
  }
  // One good frame doesn't prove the pose stayed with the golfer.
  return complete.size >= 3 && Math.max(...complete) - Math.min(...complete) >= 0.45;
}
