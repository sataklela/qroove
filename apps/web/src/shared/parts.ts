import { GENRES, STYLE_PRESETS, type GenreId } from '@qroove/config';
import type { EventPublicView } from '@qroove/contracts';

/** Which part of the evening is on now: real breaks that ended, and switchovers whose time came. */
export function currentPart(view: Pick<EventPublicView, 'breaks' | 'serverNow' | 'rules'>): number {
  const done = view.breaks.filter(
    (b) =>
      b.actualEnd !== null ||
      (b.durationSec === 0 && b.startsAt !== null && b.startsAt <= view.serverNow),
  ).length;
  return Math.max(0, Math.min(done, (view.rules?.segments.length ?? 1) - 1));
}

/** The genre of what was last played: a style, or (radio, older events) already a genre. */
export const genreOfPlayed = (id: string): GenreId | null =>
  STYLE_PRESETS.find((p) => p.id === id)?.genre ?? GENRES.find((g) => g.id === id)?.id ?? null;
