import { runCapOf } from './breaks.js';
import {
  DEFAULT_ENABLED_STYLES,
  EVENT_LIMITS,
  GENRES,
  RULE_DEFAULTS,
  STYLE_PRESETS,
  genreOf,
  type GenreId,
} from '@qroove/config';
import { z } from 'zod';

const STYLE_IDS = STYLE_PRESETS.map((s) => s.id) as [
  (typeof STYLE_PRESETS)[number]['id'],
  ...(typeof STYLE_PRESETS)[number]['id'][],
];
export const StyleId = z.enum(STYLE_IDS);
export type StyleId = z.infer<typeof StyleId>;
const GENRE_IDS = GENRES.map((g) => g.id) as [GenreId, ...GenreId[]];
export const GenreIdSchema = z.enum(GENRE_IDS);

const RunCap = z.number().int().min(1).max(RULE_DEFAULTS.maxRunCap);

/**
 * One part of the evening: the stretch between two switchovers, with its own styles and caps.
 *  - `enabledStyles` is in the organiser's order: starter songs rotate in it (ADR 0034).
 *  - `runCaps` is the most songs in a row, keyed by style. Events made before version 4 key it by
 *    genre; read it through `runCapOf`, which understands both.
 */
export const Segment = z
  .object({
    enabledStyles: z.array(StyleId).min(1).max(STYLE_IDS.length),
    masterRunCap: RunCap,
    runCaps: z.partialRecord(z.union([StyleId, GenreIdSchema]), RunCap),
  })
  .superRefine((r, ctx) => {
    if (new Set(r.enabledStyles).size !== r.enabledStyles.length) {
      ctx.addIssue({
        code: 'custom',
        message: 'enabledStyles must be unique',
        path: ['enabledStyles'],
      });
    }
    for (const s of r.enabledStyles) {
      if ((r.runCaps[s] ?? r.runCaps[genreOf(s)]) === undefined) {
        ctx.addIssue({ code: 'custom', message: `missing run cap for ${s}`, path: ['runCaps', s] });
      }
    }
  });
export type Segment = z.infer<typeof Segment>;

/** SPEC §3.1 — frozen at event start. One segment per stretch between breaks. */
export const RulesSnapshot = z.object({
  /** 4: every style is counted by itself. 3 (before 2026-12-22): by genre. */
  rulesVersion: z.union([z.literal(3), z.literal(4)]),
  segments: z
    .array(Segment)
    .min(1)
    .max(EVENT_LIMITS.maxBreaks + 1),
  submissionLimit: z.number().int().min(1).max(160),
  /** Retired (ADR 0018); only events created before then still carry these. */
  minStyleTransitions: z.literal(1).optional(),
  noSameRequesterAdjacent: z.literal(true).optional(),
  recordingUniquePerEvent: z.literal(true),
  admissionOrder: z.literal('fifo'),
});
export type RulesSnapshot = z.infer<typeof RulesSnapshot>;

/** Every style that is allowed somewhere in the evening. */
export function allowedStyles(rules: RulesSnapshot): StyleId[] {
  return STYLE_IDS.filter((id) => rules.segments.some((s) => s.enabledStyles.includes(id)));
}

/** A part where every style gets `master` songs in a row unless `ratio` (per style) says otherwise. */
export function defaultSegment(
  enabled: readonly StyleId[] = DEFAULT_ENABLED_STYLES,
  master: number = RULE_DEFAULTS.masterRunCap,
  ratio: Partial<Record<StyleId, number>> = {},
): Segment {
  const runCaps: Partial<Record<StyleId, number>> = {};
  for (const s of enabled) runCaps[s] = ratio[s] ?? master;
  return { enabledStyles: [...enabled], masterRunCap: master, runCaps };
}

/** Rules for a new event; `segmentCount` identical segments unless `segments` is given. */
export function defaultRules(
  enabled: readonly StyleId[] = DEFAULT_ENABLED_STYLES,
  master: number = RULE_DEFAULTS.masterRunCap,
  ratio: Partial<Record<StyleId, number>> = {},
  segmentCount = 1,
): RulesSnapshot {
  return {
    rulesVersion: 4,
    segments: Array.from({ length: segmentCount }, () => defaultSegment(enabled, master, ratio)),
    submissionLimit: RULE_DEFAULTS.submissionLimit,
    recordingUniquePerEvent: true,
    admissionOrder: 'fifo',
  };
}

/** The same rules with every style counted by itself: each takes its genre's number. */
export function perStyleRules(rules: RulesSnapshot): RulesSnapshot {
  if (rules.rulesVersion === 4) return rules;
  return {
    ...rules,
    rulesVersion: 4,
    segments: rules.segments.map((seg) =>
      defaultSegment(
        seg.enabledStyles,
        seg.masterRunCap,
        Object.fromEntries(seg.enabledStyles.map((s) => [s, runCapOf(seg, s)])),
      ),
    ),
  };
}
