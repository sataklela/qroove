import {
  GENRES,
  GENRE_COLOURS,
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

/** The style's colour scheme as the `--c` custom property that the swatch and chip styles read. */
export const styleBoxVars = (id: StyleId) => ({ ['--c' as string]: GENRE_COLOURS[genreOf(id)] });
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

/** Swatches for the styles of a part of the evening, in their order. */
export function StyleSwatches({
  styles,
  size = 16,
}: {
  styles: readonly StyleId[];
  size?: number;
}) {
  return (
    <span className="swatches">
      {styles.map((s) => (
        <GenreSwatch key={s} style={s} size={size} />
      ))}
    </span>
  );
}

/** "Other (Musicality Exercise)" -> "Other": the short name used on chips and cards. */
export const shortGenreLabel = (genre: GenreId): string =>
  GENRES.find((g) => g.id === genre)!.label.split(' (')[0]!;
