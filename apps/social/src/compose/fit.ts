/**
 * Tree B: is a post on theme, and how much do we want it? Pure, so it is tested without a model.
 * The model's judgement (theme fit to Qroove's problem) is a separate step in write.ts.
 */
import type { Candidate } from '../source/instagram.js';

/** The styles the lane covers, with the words that signal each. Owner, 2026-12-11. */
export const STYLES: Record<string, RegExp> = {
  salsa: /\bsalsa|salser[oa]s?\b|\bon ?[12]\b|\bcasino\b|\brueda\b/i,
  bachata: /\bbachat(a|eros?|eras?)\b|\bsensual\b/i,
  wcs: /\bwest ?coast( swing)?\b|\bwcs\b/i,
  'cha-cha': /\bcha[- ]?cha\b/i,
  mambo: /\bmambo\b/i,
  rumba: /\brumba\b/i,
  merengue: /\bmerengue\b|\bmeringue\b/i,
  reggaeton: /\breggae?ton\b/i,
  tango: /\btango\b|\bmilonga\b/i,
  'lindy hop': /\blindy( ?hop)?\b/i,
  ceroc: /\bceroc\b|\bmodern jive\b/i,
  swing: /\bswing ?danc|\bbalboa\b|\bcharleston\b/i,
};

/** Salsa, west coast swing and bachata come first (owner, 2026-12-11). */
export const WEIGHT: Record<string, number> = { salsa: 3, wcs: 3, bachata: 3 };

export const SOCIAL =
  /\bsocials?\b|\bdance ?floor\b|\bdj\b|\bplaylist\b|\bsong requests?\b|\brequests?\b|\bqueue\b|\bparty\b|\bcongress\b|\bfestival\b|\bmilonga\b|\bdance night\b/i;

/** Things the lane never touches, whatever the fit. */
const NEVER =
  /\b(kids?|children|child|under ?1[0-8]|school ?girls?|minors?)\b|\bpolitic|\belection\b|\bgambl|\bcasino night\b|\bcrypto\b|\bonlyfans\b/i;

export function stylesOf(text: string): string[] {
  return Object.entries(STYLES)
    .filter(([, re]) => re.test(text))
    .map(([s]) => s)
    .sort((a, b) => (WEIGHT[b] ?? 1) - (WEIGHT[a] ?? 1));
}

export interface Fit {
  ok: boolean;
  why: string;
  styles: string[];
  weight: number;
}

export function prefilter(
  c: Candidate,
  seen: ReadonlySet<string>,
  now: Date,
  maxAgeDays = 21,
): Fit {
  const styles = stylesOf(c.caption);
  const no = (why: string): Fit => ({ ok: false, why, styles, weight: 0 });
  if (seen.has(c.id)) return no('seen');
  if (!c.handle) return no('no author to credit');
  if (NEVER.test(c.caption)) return no('off limits');
  const age = (now.getTime() - new Date(c.timestamp).getTime()) / 864e5;
  if (!(age <= maxAgeDays)) return no('too old');
  if (!styles.length) return no('no covered style');
  if (!SOCIAL.test(c.caption)) return no('not about socials or music');
  const weight =
    Math.max(...styles.map((s) => WEIGHT[s] ?? 1)) * (1 + Math.log10(1 + c.likes + 3 * c.comments));
  return { ok: true, why: 'ok', styles, weight };
}
