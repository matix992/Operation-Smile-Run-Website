/**
 * Split validation. No checkpoint data was supplied for this event, so the
 * site omits the splits section; this validator is ready for future files.
 */
export interface SplitInput {
  checkpointId: string;
  distanceMeters: number;
  elapsedTimeMs: number;
}

export interface SplitProblem {
  checkpointId: string;
  problem: "distance-order" | "time-order" | "exceeds-final" | "beyond-distance" | "non-positive";
}

export function validateSplits(splits: SplitInput[], finalTimeMs: number | null, raceDistanceMeters: number): SplitProblem[] {
  const problems: SplitProblem[] = [];
  const sorted = [...splits].sort((a, b) => a.distanceMeters - b.distanceMeters);
  sorted.forEach((s, i) => {
    if (s.elapsedTimeMs <= 0) problems.push({ checkpointId: s.checkpointId, problem: "non-positive" });
    if (s.distanceMeters > raceDistanceMeters) problems.push({ checkpointId: s.checkpointId, problem: "beyond-distance" });
    if (finalTimeMs != null && s.elapsedTimeMs > finalTimeMs) problems.push({ checkpointId: s.checkpointId, problem: "exceeds-final" });
    const prev = sorted[i - 1];
    if (prev && prev.distanceMeters === s.distanceMeters) problems.push({ checkpointId: s.checkpointId, problem: "distance-order" });
    if (prev && s.elapsedTimeMs <= prev.elapsedTimeMs) problems.push({ checkpointId: s.checkpointId, problem: "time-order" });
  });
  return problems;
}

/** Segment times/paces derived only from real checkpoint data. */
export function segmentsOf(splits: SplitInput[]) {
  const sorted = [...splits].sort((a, b) => a.distanceMeters - b.distanceMeters);
  return sorted.map((s, i) => {
    const prev = sorted[i - 1];
    const segmentTimeMs = s.elapsedTimeMs - (prev?.elapsedTimeMs ?? 0);
    const segmentMeters = s.distanceMeters - (prev?.distanceMeters ?? 0);
    return {
      ...s,
      segmentTimeMs,
      segmentPaceSecondsPerKm: segmentMeters > 0 ? segmentTimeMs / 1000 / (segmentMeters / 1000) : null,
    };
  });
}
