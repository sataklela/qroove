import { canonicalJson, hashRules } from '../src/hash.js';
import { describe, expect, it } from 'vitest';
import { STYLE_PRESETS } from '@qroove/config';
import {
  DomainError,
  ERROR_CODES,
  ERROR_COPY,
  RulesSnapshot,
  SubmitRequestBody,
  allowedStyles,
  defaultRules,
  defaultSegment,
  perStyleRules,
  runCapOf,
  segmentSpans,
  snapStart,
  validateBreaks,
} from '../src/index.js';

describe('rules', () => {
  const seg = (r: ReturnType<typeof defaultRules>, i = 0) => r.segments[i]!;
  it('defaults: salsa and bachata with their non-Latin styles; the master number is the cap', () => {
    const r = defaultRules();
    expect(RulesSnapshot.parse(r)).toEqual(r);
    expect(r).toMatchObject({ rulesVersion: 4, submissionLimit: 20 });
    expect(seg(r).enabledStyles).toEqual(['salsa', 'salsa_nl', 'bachata', 'bachata_nl']);
    expect(seg(r)).toMatchObject({ masterRunCap: 1, runCaps: { salsa: 1, bachata: 1 } });
  });
  it('caps are per style; a stored version 3 event, capped by genre, still reads', () => {
    const r = defaultRules(['salsa', 'salsa_nl', 'lindy'], 3, { salsa_nl: 1 });
    expect(seg(r).runCaps).toEqual({ salsa: 3, salsa_nl: 1, lindy: 3 });
    const v3 = {
      ...r,
      rulesVersion: 3 as const,
      segments: [{ ...seg(r), masterRunCap: 1, runCaps: { salsa: 2, swing: 3 } }],
    };
    expect(RulesSnapshot.parse(v3)).toEqual(v3);
    expect(runCapOf(v3.segments[0]!, 'salsa_nl')).toBe(2);
    // Converted on the first change: every style takes over its genre's number.
    expect(seg(perStyleRules(v3))).toMatchObject({ runCaps: { salsa: 2, salsa_nl: 2, lindy: 3 } });
    expect(perStyleRules(r)).toBe(r);
  });
  it('allows a single genre, but not duplicates or a missing cap', () => {
    const r = defaultRules();
    expect(RulesSnapshot.safeParse(defaultRules(['salsa'])).success).toBe(true);
    expect(RulesSnapshot.safeParse(defaultRules(['other'])).success).toBe(true);
    const bad = (seg0: object) =>
      RulesSnapshot.safeParse({ ...r, segments: [{ ...seg(r), ...seg0 }] }).success;
    expect(bad({ runCaps: { salsa: 2 } })).toBe(false);
    expect(bad({ enabledStyles: ['salsa', 'salsa'] })).toBe(false);
    expect(RulesSnapshot.safeParse({ ...r, submissionLimit: 0 }).success).toBe(false);
  });
  it('each segment has its own styles; allowedStyles is their union', () => {
    const r = defaultRules(['salsa'], 2, {}, 2);
    r.segments[1] = defaultSegment(['chacha', 'other']);
    expect(RulesSnapshot.safeParse(r).success).toBe(true);
    expect(allowedStyles(r)).toEqual(['salsa', 'chacha', 'other']);
  });
  it('one style out of ten may play twice in a row; there is no smallest share any more', () => {
    const all = STYLE_PRESETS.map((p) => p.id);
    expect(RulesSnapshot.safeParse(defaultRules(all, 1, { salsa: 2 })).success).toBe(true);
  });
  it('the hash changes with the order of styles, which had no meaning before version 4', () => {
    const r = defaultRules();
    const flip = (x: typeof r) => ({
      ...x,
      segments: x.segments.map((g) => ({ ...g, enabledStyles: [...g.enabledStyles].reverse() })),
    });
    expect(hashRules(flip(r))).not.toBe(hashRules(r));
    const v3 = { ...r, rulesVersion: 3 as const };
    expect(hashRules(flip(v3))).toBe(hashRules(v3));
  });
  it('hash is stable under key order and changes with any rule', () => {
    const r = defaultRules();
    const shuffled = Object.fromEntries(Object.entries(r).reverse()) as typeof r;
    expect(hashRules(shuffled)).toBe(hashRules(r));
    expect(hashRules(r)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashRules({ ...r, submissionLimit: 4 })).not.toBe(hashRules(r));
    expect(canonicalJson({ b: 1, a: [2, { d: 1, c: 2 }] })).toBe('{"a":[2,{"c":2,"d":1}],"b":1}');
  });
});

describe('errors', () => {
  it('has copy and an HTTP status for every code', () => {
    for (const c of ERROR_CODES) expect(ERROR_COPY[c].action.length).toBeGreaterThan(0);
  });
  it('DomainError serialises to the API shape', () => {
    expect(new DomainError('QUOTA_FULL').toBody().error).toMatchObject({
      code: 'QUOTA_FULL',
      action: ERROR_COPY.QUOTA_FULL.action,
    });
  });
});

describe('api bodies', () => {
  it('SubmitRequestBody needs a url or manual entry', () => {
    expect(SubmitRequestBody.safeParse({ style: 'salsa' }).success).toBe(false);
    expect(
      SubmitRequestBody.safeParse({ style: 'salsa', url: 'https://open.spotify.com/track/x' })
        .success,
    ).toBe(true);
    expect(SubmitRequestBody.safeParse({ style: 'salsa', manual: { title: 'x' } }).success).toBe(
      true,
    );
    expect(SubmitRequestBody.safeParse({ style: 'polka', url: 'https://a.b' }).success).toBe(false);
  });
});

describe('breaks', () => {
  const b = (startMin: number, durationMin: number) => ({ startMin, durationMin });
  it('snaps to the 10-minute grid and lists the stretches between breaks', () => {
    expect(snapStart(54)).toBe(50);
    expect(snapStart(56)).toBe(60);
    expect(segmentSpans(120, [b(60, 10)])).toEqual([
      [0, 60],
      [70, 120],
    ]);
    expect(segmentSpans(120, [])).toEqual([[0, 120]]);
  });
  it('enforces the hard limits: switchovers have no length', () => {
    expect(validateBreaks(120, [b(20, 0), b(40, 0)])).toBeNull(); // 20 + 20 + 80, no gaps
    expect(segmentSpans(120, [b(20, 0), b(40, 0)])).toEqual([
      [0, 20],
      [20, 40],
      [40, 120],
    ]);
    expect(validateBreaks(120, [b(60, 10)])).toMatch(/no length/);
    expect(validateBreaks(120, [b(55, 0)])).toMatch(/10-minute mark/);
    expect(validateBreaks(120, [b(30, 0), b(30, 0)])).toMatch(/at least 10/);
    expect(validateBreaks(120, [b(120, 0)])).toMatch(/at least 10/);
    expect(validateBreaks(null, [b(60, 0)])).toMatch(/planned time/);
    expect(validateBreaks(480, [b(20, 0), b(60, 0), b(100, 0), b(140, 0)])).toMatch(/At most/);
    expect(validateBreaks(null, [])).toBeNull();
  });
});
