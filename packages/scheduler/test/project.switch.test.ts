import { describe, expect, it } from 'vitest';
import { EMPTY_HISTORY, projectQueue, type Candidate } from '../src/index.js';

const song = (i: number, style: string): Candidate => ({
  requestId: `${style}${i}`,
  ownerId: `o${i}`,
  style,
  variant: style,
  acceptedSeq: i,
  canonicalKey: `${style}${i}`,
  durationMs: 240_000,
  playable: true,
});
const rules = (styles: string[]) => ({
  enabledStyles: styles,
  allowedVariants: styles,
  runCaps: Object.fromEntries(styles.map((s) => [s, 1])),
});

describe('switchovers (zero-length breaks)', () => {
  it('plays straight through: no gap, and later songs follow the next part', () => {
    const MIN = 60_000;
    const p = projectQueue({
      candidates: [
        ...[0, 1, 2, 3, 4, 5].map((i) => song(i, 'salsa')),
        ...[6, 7, 8].map((i) => song(i, 'bachata')),
      ],
      history: EMPTY_HISTORY,
      rules: rules(['salsa']),
      ruleWindows: [
        { fromMs: Number.NEGATIVE_INFINITY, rules: rules(['salsa']) },
        { fromMs: 20 * MIN, rules: rules(['salsa', 'bachata']) },
      ],
      nowMs: 0,
      endAtMs: 60 * MIN,
      currentRemainingMs: null,
      breaks: [{ startMs: 20 * MIN, endMs: 20 * MIN }],
      overheadSec: 0,
    });
    const starts = p.items.map((i) => i.predictedStartMs!);
    for (let k = 1; k < starts.length; k++) expect(starts[k]! - starts[k - 1]!).toBe(4 * MIN); // no gaps
    const firstBachata = p.items.find((i) => i.requestId.startsWith('bachata'))!;
    expect(firstBachata.predictedStartMs!).toBeGreaterThanOrEqual(20 * MIN);
    expect(p.items.length).toBeGreaterThan(6);
  });
});
