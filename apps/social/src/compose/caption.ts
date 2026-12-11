/**
 * Tree D: the caption. The writer gives our prose; code adds the credit, the link to the
 * original post and the hashtags, so a model can never drop or misspell them.
 */
const STYLE_TAGS: Record<string, string> = {
  salsa: '#salsa',
  bachata: '#bachata',
  wcs: '#westcoastswing',
  'cha-cha': '#chacha',
  mambo: '#mambo',
  rumba: '#rumba',
  merengue: '#merengue',
  reggaeton: '#reggaeton',
  tango: '#tango',
  'lindy hop': '#lindyhop',
  ceroc: '#ceroc',
  swing: '#swingdance',
};

export const MAIN_TAG = '#qroove';
export const MAX_TAGS = 8;

export interface CaptionInput {
  prose: string;
  styles: string[];
  credit?: { handle: string; permalink: string } | undefined;
}

export function buildCaption({ prose, styles, credit }: CaptionInput): string {
  const tags = [
    MAIN_TAG,
    ...styles.map((s) => STYLE_TAGS[s]).filter(Boolean),
    '#socialdance',
    '#dancesocial',
  ]
    .filter((t, i, a) => a.indexOf(t) === i)
    .slice(0, MAX_TAGS) as string[];
  const parts = [prose.trim()];
  if (credit) parts.push(`Inspired by @${credit.handle}: ${credit.permalink}`);
  parts.push(tags.join(' '));
  return parts.join('\n\n');
}

/** The prose alone, as the voice gate scores it. */
export const proseOf = (caption: string): string =>
  caption.split(/\n\nInspired by @|\n\n#qroove/)[0]!.trim();

/** Words a caption or frame must never carry (tree D). */
export const FORBIDDEN =
  /\bupvote|\blink in bio\b|\bswipe\b|\bfollow us\b|\bbuy\b|\bdownload now\b|[\u{1F300}-\u{1FAFF}]/iu;
