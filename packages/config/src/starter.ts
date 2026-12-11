import { SALSA_CORE_URL } from './starterBackups.js';
import type { StyleId } from './styles.js';

/**
 * House playlists: a new one-tap event starts with a few songs from each, so the music can begin
 * before anyone has asked for anything. Public Spotify, Apple Music or YouTube playlist links
 * (the same kinds the playlist importer reads). Links are per style, in priority order: a later
 * link only tops up when the earlier ones run short. A genre's styles are mixed together. A style without a link adds nothing.
 */
export const STARTER_PLAYLISTS: Partial<Record<StyleId, readonly string[]>> = {
  // Core salsa first (saved copy in starterBackups.ts); Salsa 120 BPM second, topping up only.
  salsa: [SALSA_CORE_URL, 'https://open.spotify.com/playlist/4wWhwtnZIPIcxAifhXU0cI'],
  // Salsa 100 BPM: used only when non-Latin salsa is on without Salsa (see STARTER_ONLY_WITHOUT).
  salsa_nl: ['https://open.spotify.com/playlist/12k0ligO1ZLpetaTRLQC12'],
  bachata: ['https://open.spotify.com/playlist/3PbBzYXzpMey4k2WoH3JYr'],
  bachata_nl: ['https://open.spotify.com/playlist/0mJA7Z7agM34BpbAJXckhJ'],
  chacha: ['https://open.spotify.com/playlist/3VsLjjAEeZg6imwlYtpLf2'],
  other: ['https://open.spotify.com/playlist/29zrvu22yEsmOwgCyOTexO'],
  ceroc: ['https://open.spotify.com/playlist/0vTojAuj1M3dzLAMy2bxby'],
  lindy: ['https://open.spotify.com/playlist/2HFgRajArOx9O903lcGCxe'],
  wcs: ['https://open.spotify.com/playlist/5GigOXHYhA3rzxs8BR6JC5'],
};

/**
 * A style's house lists are used only when the other style is not also on: with Salsa selected,
 * the core salsa list alone starts the night; non-Latin salsa on its own gets Salsa 100 BPM.
 */
export const STARTER_ONLY_WITHOUT: Partial<Record<StyleId, StyleId>> = { salsa_nl: 'salsa' };

/**
 * Curated fallbacks: a second tier after the house starters, credited to the person who made the
 * list (shown as their name, not "Starter"). Every event that plays the style gets the list,
 * shuffled, so the music runs for hours before the radio fallback is needed.
 */
export const CURATED_FALLBACKS: ReadonlyArray<{
  /** Stable id; the songs' owner is the participant `curator-<id>`. */
  id: string;
  by: string;
  style: StyleId;
  url: string;
}> = [
  {
    id: 'jbn',
    by: 'JBN',
    style: 'bachata',
    url: 'https://open.spotify.com/playlist/4Z2UQriPBXTNxnOtDpp7oP',
  },
  {
    // UNO Salsa, the house salsa list until 2026-12-10.
    id: 'rxh',
    by: 'RXH',
    style: 'salsa',
    url: 'https://open.spotify.com/playlist/78nRKh3WcwPwR6QMmlg6zR',
  },
];

/** Most songs one curated fallback adds to an event (about four hours). */
export const CURATED_MAX_SONGS = 60;

/** How many starter songs each genre gets. */
export const STARTER_PER_GENRE = 10;

/** "abc123" -> "ABC-123": the permanent room code, as two easy-to-say triplets. */
export const formatRoomCode = (slug: string): string => {
  const c = slug.toUpperCase();
  return `${c.slice(0, 3)}-${c.slice(3)}`;
};
