/**
 * Dance styles. A style belongs to a genre; the scheduler counts style changes and run caps per
 * genre, so "Salsa" followed by "Non-Latin salsa-compatible" is not a change.
 */
export const STYLE_PRESETS = [
  { id: 'salsa', label: 'Salsa', genre: 'salsa' },
  { id: 'salsa_nl', label: 'Non-Latin salsa-compatible', genre: 'salsa' },
  { id: 'bachata', label: 'Bachata', genre: 'bachata' },
  { id: 'bachata_nl', label: 'Non-Latin bachata-compatible', genre: 'bachata' },
  { id: 'chacha', label: 'Cha-cha', genre: 'chacha' },
  { id: 'chacha_nl', label: 'Non-Latin cha-cha-compatible', genre: 'chacha' },
  { id: 'other', label: 'Other (Musicality Exercise)', genre: 'other' },
  { id: 'ceroc', label: 'Ceroc', genre: 'swing' },
  { id: 'lindy', label: 'Lindy Hop', genre: 'swing' },
  { id: 'wcs', label: 'West Coast Swing', short: 'WCS', genre: 'swing' },
] as const;

export type StyleId = (typeof STYLE_PRESETS)[number]['id'];
export type GenreId = (typeof STYLE_PRESETS)[number]['genre'];

export const GENRES: ReadonlyArray<{ id: GenreId; label: string }> = [
  { id: 'salsa', label: 'Salsa' },
  { id: 'bachata', label: 'Bachata' },
  { id: 'chacha', label: 'Cha-cha' },
  { id: 'other', label: 'Other (Musicality Exercise)' },
  { id: 'swing', label: 'Swing' },
];

export const genreOf = (style: StyleId): GenreId =>
  STYLE_PRESETS.find((s) => s.id === style)!.genre;

/** Distinct genres of a set of styles, in preset order. */
export const genresOf = (styles: readonly StyleId[]): GenreId[] =>
  GENRES.map((g) => g.id).filter((g) => styles.some((s) => genreOf(s) === g));

export const DEFAULT_ENABLED_STYLES: readonly StyleId[] = [
  'salsa',
  'salsa_nl',
  'bachata',
  'bachata_nl',
];

/**
 * Colour code, shared by the live deck and the planner (each is drawn with a thin white outline so
 * it never disappears into the background). Non-Latin styles use their genre's colour with white
 * diagonal stripes. Colour is never the only signal: names accompany every swatch.
 */
export const GENRE_COLOURS: Record<GenreId, string> = {
  salsa: '#ef4444',
  bachata: '#3b82f6',
  chacha: '#d97706',
  other: '#a855f7',
  swing: '#10b981',
};

export const isNonLatin = (style: StyleId): boolean => style.endsWith('_nl');

/** The hatch that tells styles of one genre (and so one colour) apart. */
export type StylePattern = 'solid' | 'striped' | 'dotted' | 'crossed';
export const patternOf = (style: StyleId): StylePattern =>
  isNonLatin(style)
    ? 'striped'
    : style === 'lindy'
      ? 'dotted'
      : style === 'wcs'
        ? 'crossed'
        : 'solid';

/** A short name for narrow screens, when the full one is too long (West Coast Swing → WCS). */
export const styleShortLabel = (style: StyleId): string => {
  const p = STYLE_PRESETS.find((s) => s.id === style)!;
  return 'short' in p ? p.short : p.label;
};
