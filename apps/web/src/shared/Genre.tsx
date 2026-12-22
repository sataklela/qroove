import {
  GENRE_COLOURS,
  GENRES,
  STYLE_PRESETS,
  genreOf,
  patternOf,
  styleShortLabel,
  type GenreId,
  type StyleId,
} from '@qroove/config';

export const styleName = (id: string) => STYLE_PRESETS.find((s) => s.id === id)?.label ?? id;

/** A style's name, swapped for its short form (West Coast Swing → WCS) on narrow screens. */
export function StyleLabel({ id }: { id: StyleId }) {
  const full = styleName(id);
  const short = styleShortLabel(id);
  if (short === full) return <>{full}</>;
  return (
    <>
      <span className="label-full">{full}</span>
      <abbr className="label-short" title={full} aria-hidden="true">
        {short}
      </abbr>
    </>
  );
}
const ROWS: Array<[StyleId, StyleId]> = [
  ['salsa', 'salsa_nl'],
  ['bachata', 'bachata_nl'],
  ['chacha', 'chacha_nl'],
];
/** Swing has three dances of its own, each a switch, instead of a non-Latin variant. */
const SWING: StyleId[] = ['ceroc', 'lindy', 'wcs'];
/** The style's colour scheme as the `--c` custom property that the swatch and chip styles read. */
export const styleBoxVars = (id: StyleId) => ({ ['--c' as string]: GENRE_COLOURS[genreOf(id)] });
/** The same colour scheme for a whole genre. */
export const genreBoxVars = (id: GenreId) => ({ ['--c' as string]: GENRE_COLOURS[id] });

const known = (id: string): id is StyleId => STYLE_PRESETS.some((s) => s.id === id);

/**
 * The colour code for a style: its genre's colour, plus a white pattern that tells the styles of
 * one genre apart (`patternOf`: non-Latin striped, Lindy Hop dotted, West Coast Swing crossed).
 * Always drawn with a thin white outline so no colour can vanish into the background.
 */
export function GenreSwatch({
  style,
  size = 20,
  label = true,
}: {
  style: string;
  size?: number;
  /** Expose the style name to screen readers and as a tooltip. */
  label?: boolean;
}) {
  if (!known(style)) return <span>{style}</span>;
  const name = styleName(style);
  return (
    <span
      className={`swatch ${patternOf(style)}`}
      style={{ ['--c' as string]: GENRE_COLOURS[genreOf(style)], width: size, height: size }}
      {...(label ? { role: 'img', 'aria-label': name, title: name } : { 'aria-hidden': true })}
    />
  );
}

/** A genre (not a style): used for ratio drums and run indicators. */
export function GenreDot({ genre, size = 20 }: { genre: GenreId; size?: number }) {
  const name = GENRES.find((g) => g.id === genre)?.label ?? genre;
  return (
    <span
      className="swatch"
      role="img"
      aria-label={name}
      title={name}
      style={{ ['--c' as string]: GENRE_COLOURS[genre], width: size, height: size }}
    />
  );
}

/** Swatches for a set of styles, e.g. a segment of the evening. */
export function StyleSwatches({
  styles,
  size = 16,
}: {
  styles: readonly StyleId[];
  size?: number;
}) {
  return (
    <span className="swatches">
      {STYLE_PRESETS.filter((s) => styles.includes(s.id)).map((s) => (
        <GenreSwatch key={s.id} style={s.id} size={size} />
      ))}
    </span>
  );
}

/** "Other (Musicality Exercise)" -> "Other": the short name used on chips and cards. */
export const shortGenreLabel = (genre: GenreId): string =>
  GENRES.find((g) => g.id === genre)!.label.split(' (')[0]!;

/**
 * Pick styles: one card per genre with the genre itself on top and, underneath, its non-Latin
 * compatible variant as an independent switch. "Other" has no variant. Each control maps straight
 * onto one style, so nothing is changed behind the organiser's back when a parent is switched off.
 */
export function GenreGroups({
  value,
  onChange,
  label = 'Dance styles',
}: {
  value: ReadonlySet<StyleId>;
  onChange: (next: Set<StyleId>) => void;
  label?: string;
}) {
  const toggle = (id: StyleId) => {
    const next = new Set(value);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange(next);
  };
  const control = (id: StyleId, kind: 'genre' | 'variant') => (
    <button
      key={id}
      type="button"
      role="checkbox"
      aria-checked={value.has(id)}
      className={`genre-toggle ${kind}${value.has(id) ? ' on' : ''}`}
      style={styleBoxVars(id)}
      onClick={() => toggle(id)}
    >
      <GenreSwatch style={id} size={14} label={false} />
      <StyleLabel id={id} />
    </button>
  );
  return (
    <div role="group" aria-label={label} className="genre-groups">
      {ROWS.map(([base, nonLatin]) => (
        <div key={base} className="genre-group" style={styleBoxVars(base)}>
          {control(base, 'genre')}
          {control(nonLatin, 'variant')}
        </div>
      ))}
      <div className="genre-group other" style={styleBoxVars('other')}>
        {control('other', 'genre')}
        <p className="muted small">Special exercises and warm-ups. No variant.</p>
      </div>
      <div className="genre-group swing" style={genreBoxVars('swing')}>
        <p className="genre-heading">Swing</p>
        {SWING.map((id) => control(id, 'genre'))}
      </div>
    </div>
  );
}
