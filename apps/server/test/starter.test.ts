import { describe, expect, it } from 'vitest';
import {
  CURATED_FALLBACKS,
  SALSA_CORE_URL,
  STARTER_BACKUPS,
  STARTER_PLAYLISTS,
} from '@qroove/config';
import { createStarter } from '../src/ingestion/starter.js';
import type { Playlist } from '../src/ingestion/playlist.js';

const list = (prefix: string, n: number): Playlist => ({
  platform: 'spotify',
  tracks: Array.from({ length: n }, (_, i) => ({
    title: `${prefix}${i}`,
    artist: 'A',
    durationMs: 200_000,
    sourceUrl: null,
  })),
});

describe('starter songs', () => {
  const lists: Record<string, ReturnType<typeof list>> = {
    s1: list('s1-', 30),
    s2: list('s2-', 30),
    nl: list('nl-', 30),
    b: list('b-', 30),
  };
  const starter = createStarter({
    resolvePlaylist: async (u) => lists[u]!,
    now: () => 0,
    playlists: { salsa: ['s1', 's2'], salsa_nl: ['nl'], bachata: ['b'], chacha: ['b'] },
    curated: [],
  });

  it('uses a genre’s first lists first, keeps each song’s own style, and alternates genres', async () => {
    const out = await starter.pick(['salsa', 'salsa_nl', 'bachata'], () => 0.37, 9e9);
    expect(out).toHaveLength(20);
    const salsa = out.filter((s) => s.style.startsWith('salsa'));
    expect(salsa).toHaveLength(10);
    // s2 is salsa's second list: with s1 long enough, only s1 is used.
    expect(salsa.every((s) => s.title.startsWith('s1-'))).toBe(true);
    expect(
      salsa.filter((s) => s.style === 'salsa_nl').every((s) => s.title.startsWith('nl-')),
    ).toBe(true);
    expect(out[0]!.style.startsWith('salsa')).not.toBe(out[1]!.style.startsWith('salsa'));
  });

  it('uses a style’s second list only to top up when the first runs short', async () => {
    const tiered = (first: number) =>
      createStarter({
        resolvePlaylist: async (u) => ({ core: list('core-', first), bpm: list('bpm-', 30) })[u]!,
        now: () => 0,
        playlists: { salsa: ['core', 'bpm'] },
        curated: [],
      });
    const full = await tiered(30).pick(['salsa'], () => 0.37, 9e9);
    expect(full.every((s) => s.title.startsWith('core-'))).toBe(true);
    const short = await tiered(4).pick(['salsa'], () => 0.37, 9e9);
    expect(short.map((s) => s.title.split('-')[0])).toEqual([
      ...Array(4).fill('core'),
      ...Array(6).fill('bpm'),
    ]);
  });

  it('adds nothing for a style that is not enabled', async () => {
    const out = await starter.pick(['bachata'], () => 0.5, 9e9);
    expect(out.every((s) => s.style === 'bachata')).toBe(true);
  });

  it('adds a curated fallback after the starters, credited to its curator, only for its style', async () => {
    const withJbn = createStarter({
      resolvePlaylist: async (u) => ({ ...lists, j: list('j-', 80) })[u]!,
      now: () => 0,
      playlists: { salsa: ['s1'], bachata: ['b'] },
      curated: [{ id: 'jbn', by: 'JBN', style: 'bachata', url: 'j' }],
    });
    const out = await withJbn.pick(['salsa', 'bachata'], () => 0.42, 60 * 60_000);
    const jbn = out.filter((s) => s.ownerId === 'curator-jbn');
    expect(jbn).toHaveLength(60);
    expect(jbn.every((s) => s.ownerNickname === 'JBN' && s.style === 'bachata')).toBe(true);
    // Starters first, then the curated list; not cut to the planned time.
    expect(out.findIndex((s) => s.ownerId)).toBe(out.length - 60);
    expect(await withJbn.pick(['salsa'], () => 0.42, 9e9)).toHaveLength(10);
  });

  it('uses the non-Latin salsa list only when Salsa itself is off', async () => {
    const both = await starter.pick(['salsa', 'salsa_nl'], () => 0.3, 9e9);
    expect(both.some((x) => x.title.startsWith('nl-'))).toBe(false);
    const nlOnly = await starter.pick(['salsa_nl'], () => 0.3, 9e9);
    expect(nlOnly.length).toBeGreaterThan(0);
    expect(nlOnly.every((x) => x.title.startsWith('nl-'))).toBe(true);
  });

  it('starts salsa from the core list then Salsa 120 BPM, Salsa 100 BPM for non-Latin, and credits UNO Salsa to RXH', () => {
    // Salsa 120 BPM is the second salsa list: it only tops up the core list.
    expect(STARTER_PLAYLISTS.salsa).toEqual([
      SALSA_CORE_URL,
      'https://open.spotify.com/playlist/4wWhwtnZIPIcxAifhXU0cI',
    ]);
    expect(STARTER_PLAYLISTS.salsa_nl).toEqual([
      'https://open.spotify.com/playlist/12k0ligO1ZLpetaTRLQC12',
    ]);
    expect(CURATED_FALLBACKS.find((c) => c.id === 'rxh')).toMatchObject({
      by: 'RXH',
      style: 'salsa',
      url: 'https://open.spotify.com/playlist/78nRKh3WcwPwR6QMmlg6zR',
    });
  });

  it('falls back to the saved copy of the core salsa list when Spotify cannot be read', async () => {
    const offline = createStarter({
      resolvePlaylist: async () => {
        throw new Error('gone');
      },
      now: () => 0,
      curated: [],
    });
    const out = await offline.pick(['salsa'], () => 0.5, 9e9);
    expect(out).toHaveLength(10);
    const saved = new Set(STARTER_BACKUPS[SALSA_CORE_URL]!.map((t) => t.title));
    expect(
      out.every(
        (x) => saved.has(x.title) && x.sourceUrl?.startsWith('https://open.spotify.com/track/'),
      ),
    ).toBe(true);
  });
});
