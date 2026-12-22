import { EVENT_LIMITS, genreOf, genresOf, type GenreId, type StyleId } from '@qroove/config';

export interface BreakSlot {
  /** Minutes from the start of the event to the switchover (a multiple of 10). */
  startMin: number;
  /** Always 0 for new events; older events may still hold a real break here. */
  durationMin: number;
}

/** Snaps a position (minutes) to the 10-minute grid used on the timeline. */
export const snapStart = (min: number) =>
  Math.round(min / EVENT_LIMITS.breakStartStepMin) * EVENT_LIMITS.breakStartStepMin;

/** The stretches of music between breaks, as [from, to) minutes. */
export function segmentSpans(
  plannedMin: number,
  breaks: readonly BreakSlot[],
): Array<[number, number]> {
  const sorted = [...breaks].sort((a, b) => a.startMin - b.startMin);
  const spans: Array<[number, number]> = [];
  let from = 0;
  for (const b of sorted) {
    spans.push([from, b.startMin]);
    from = b.startMin + b.durationMin;
  }
  spans.push([from, plannedMin]);
  return spans;
}

/**
 * Returns a plain-language problem, or null when the switchovers fit. Hard limits, enforced
 * server-side. A switchover has no length: the evening moves straight on to the next part.
 */
export function validateBreaks(
  plannedMin: number | null,
  breaks: readonly BreakSlot[],
): string | null {
  if (breaks.length === 0) return null;
  if (plannedMin === null) return 'Set a planned time before splitting the evening.';
  if (breaks.length > EVENT_LIMITS.maxBreaks)
    return `At most ${EVENT_LIMITS.maxBreaks + 1} parts in an evening.`;
  for (const b of breaks) {
    if (b.durationMin !== 0) return 'A switchover has no length: the music never stops.';
    if (!Number.isInteger(b.startMin) || b.startMin % EVENT_LIMITS.breakStartStepMin !== 0) {
      return `Switchovers sit on a ${EVENT_LIMITS.breakStartStepMin}-minute mark.`;
    }
  }
  const sorted = [...breaks].sort((a, b) => a.startMin - b.startMin);
  let cursor = 0;
  for (const s of sorted) {
    if (s.startMin - cursor < EVENT_LIMITS.minMusicSegmentMin) {
      return `Every part of the evening needs at least ${EVENT_LIMITS.minMusicSegmentMin} minutes.`;
    }
    cursor = s.startMin;
  }
  if (plannedMin - cursor < EVENT_LIMITS.minMusicSegmentMin) {
    return `Every part of the evening needs at least ${EVENT_LIMITS.minMusicSegmentMin} minutes.`;
  }
  return null;
}

/**
 * If any playlist songs are queued, every genre that is active somewhere in the evening needs at
 * least one of them (a Latin style's song or its non-Latin counterpart's covers the genre).
 */
export function songCoverageProblem(
  allowed: readonly StyleId[],
  songStyles: readonly StyleId[],
): string | null {
  if (songStyles.length === 0) return null;
  for (const s of songStyles) {
    if (!allowed.includes(s)) return 'A song is for a style that is not part of the event.';
  }
  const have = new Set(songStyles.map(genreOf));
  const missing = genresOf(allowed).filter((g) => !have.has(g));
  return missing.length > 0
    ? 'Every genre needs at least one playlist song, or remove them all.'
    : null;
}

/** The most songs in a row for a style, in an event of any rules version. */
export const runCapOf = (
  seg: { runCaps: Readonly<Partial<Record<StyleId | GenreId, number>>> },
  style: StyleId,
): number => seg.runCaps[style] ?? seg.runCaps[genreOf(style)] ?? 1;
