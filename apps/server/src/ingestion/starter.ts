import {
  CURATED_FALLBACKS,
  CURATED_MAX_SONGS,
  STARTER_PER_GENRE,
  STARTER_BACKUPS,
  STARTER_ONLY_WITHOUT,
  STARTER_PLAYLISTS,
  genreOf,
  type StyleId as ConfigStyle,
} from '@qroove/config';
import type { StyleId } from '@qroove/contracts';
import type { SeedSong } from '../domain/draft.js';
import { safeSourceUrl } from './parseLink.js';
import { capPlaytime, interleave, type Playlist } from './playlist.js';

const TTL_MS = 6 * 60 * 60_000;

export interface StarterSource {
  /** Starter songs for a new event: a random few from each house playlist, genres in turn. */
  pick(styles: readonly StyleId[], rand: () => number, maxMs: number): Promise<SeedSong[]>;
}

/**
 * House playlists (ADR 0027). Each list is read through the ordinary playlist importer and kept
 * in memory for six hours; if a later read fails the last good copy is used. A playlist that
 * cannot be read at all simply gives no songs: creating an event never fails because of it.
 */
export function createStarter(opts: {
  resolvePlaylist: (url: string) => Promise<Playlist>;
  now: () => number;
  playlists?: Partial<Record<ConfigStyle, readonly string[]>>;
  perGenre?: number;
  curated?: typeof CURATED_FALLBACKS;
}): StarterSource {
  const links = opts.playlists ?? STARTER_PLAYLISTS;
  const perGenre = opts.perGenre ?? STARTER_PER_GENRE;
  const curated = opts.curated ?? CURATED_FALLBACKS;
  const cache = new Map<string, { at: number; tracks: Playlist['tracks'] }>();

  async function load(url: string): Promise<Playlist['tracks']> {
    const hit = cache.get(url);
    if (hit && opts.now() - hit.at < TTL_MS) return hit.tracks;
    try {
      const { tracks } = await opts.resolvePlaylist(url);
      cache.set(url, { at: opts.now(), tracks });
      return tracks;
    } catch {
      // Never read before: fall back to the saved copy, if this list has one.
      return hit?.tracks ?? [...(STARTER_BACKUPS[url] ?? [])];
    }
  }

  return {
    async pick(styles, rand, maxMs) {
      const lists: SeedSong[][] = [];
      // In the order the organiser gave the styles.
      for (const g of new Set(styles.map((s) => genreOf(s as ConfigStyle)))) {
        // Every enabled style of the genre contributes its own lists. A style's lists are in
        // priority order: the first lists of all styles are mixed together and used first; a
        // later list only tops up when the earlier ones run short.
        const tiers: SeedSong[][] = [];
        for (const style of styles) {
          if (genreOf(style as ConfigStyle) !== g) continue;
          const unless = STARTER_ONLY_WITHOUT[style as ConfigStyle];
          if (unless && styles.includes(unless as StyleId)) continue;
          for (const [tier, url] of (links[style as ConfigStyle] ?? []).entries()) {
            const pool = (tiers[tier] ??= []);
            for (const t of await load(url)) {
              pool.push({
                title: t.title,
                artist: t.artist,
                durationMs: t.durationMs,
                sourceUrl: safeSourceUrl(t.sourceUrl),
                style,
              });
            }
          }
        }
        // Each tier shuffled, so each event starts with a different few.
        for (const t of tiers) if (t) shuffle(t, rand);
        const pool = tiers.flatMap((t) => t ?? []);
        if (pool.length === 0) continue;
        lists.push(capPlaytime(pool, Infinity, perGenre));
      }
      const starters = capPlaytime(interleave(lists), maxMs);
      // Curated fallbacks come after, for every event that plays their style, and are not limited
      // to the planned time: they keep the music going before the radio takes over.
      const extra: SeedSong[] = [];
      const seen = new Set(starters.map((s) => `${s.title}|${s.artist}`.toLowerCase()));
      for (const c of curated) {
        if (!styles.includes(c.style as StyleId)) continue;
        const pool = (await load(c.url)).slice();
        shuffle(pool, rand);
        let n = 0;
        for (const t of pool) {
          const k = `${t.title}|${t.artist}`.toLowerCase();
          if (seen.has(k) || n >= CURATED_MAX_SONGS) continue;
          seen.add(k);
          n++;
          extra.push({
            title: t.title,
            artist: t.artist,
            durationMs: t.durationMs,
            sourceUrl: safeSourceUrl(t.sourceUrl),
            style: c.style as StyleId,
            ownerId: `curator-${c.id}`,
            ownerNickname: c.by,
          });
        }
      }
      return [...starters, ...extra];
    },
  };
}

/** Fisher–Yates, in place. */
function shuffle<T>(a: T[], rand: () => number): void {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
}
