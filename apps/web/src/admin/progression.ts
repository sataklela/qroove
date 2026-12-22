/**
 * A rough count only: one song every 3.5 to 5 minutes of music. The real number depends on the
 * songs people add, so the planner always labels it approximate.
 */
export function trackEstimate(musicMin: number): { min: number; max: number } {
  return {
    min: Math.max(2, Math.floor(musicMin / 5)),
    max: Math.max(3, Math.ceil(musicMin / 3.5)),
  };
}

/**
 * Five songs per quarter hour of planned time, rounded to five and kept between 5 and 50 — and
 * never above what the event may hold (`maxSubmissionLimit`).
 */
export function syncedLimit(plannedMin: number, ceiling: number): number {
  const wanted = Math.round(plannedMin / 15) * 5;
  return Math.min(ceiling, Math.min(50, Math.max(5, wanted)));
}
