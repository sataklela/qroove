import type { StyleId } from '@qroove/config';

/**
 * A music link shared into Qroove (Android share sheet or the installed web app's share target)
 * waits here, on this device only, until the page it was sent to picks it up.
 */
const SHARED = 'qroove:shared';
const RECENT = 'qroove:recent-events';
/** Events joined longer ago than this are not offered as share targets. */
const RECENT_MS = 18 * 60 * 60 * 1000;

export interface SharedLink {
  link: string;
  /** Where it was sent: an event's room code, or a style for a new event. */
  to: { slug: string } | { style: StyleId };
}

/** The first web link in shared text (apps add words around it, e.g. "Check out this playlist…"). */
export function linkInText(text: string): string | null {
  return /https?:\/\/[^\s<>"]+/i.exec(text)?.[0] ?? null;
}

/** Spotify, YouTube (Music) and Apple Music links only: everything else is not music Qroove can read. */
export function isMusicLink(link: string): boolean {
  try {
    const h = new URL(link).hostname.toLowerCase();
    return [
      'open.spotify.com',
      'spotify.link',
      'spotify.app.link',
      'www.youtube.com',
      'youtube.com',
      'm.youtube.com',
      'music.youtube.com',
      'youtu.be',
      'music.apple.com',
      'geo.music.apple.com',
    ].includes(h);
  } catch {
    return false;
  }
}

export function stashShared(s: SharedLink): void {
  try {
    sessionStorage.setItem(SHARED, JSON.stringify(s));
  } catch {
    /* private mode: the link is simply not carried over */
  }
}

/** The shared link if it was sent to this event (call `forgetShared` once it is used). */
export function sharedForEvent(slug: string): string | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(SHARED) ?? 'null') as SharedLink | null;
    if (!s || typeof s.link !== 'string' || !('slug' in s.to)) return null;
    return s.to.slug.toUpperCase() === slug.toUpperCase() ? s.link : null;
  } catch {
    return null;
  }
}

/** The link shared for a new event, with the style it was meant for. Does not forget it. */
export function sharedForNewEvent(): { link: string; style: StyleId } | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(SHARED) ?? 'null') as SharedLink | null;
    return s && typeof s.link === 'string' && 'style' in s.to
      ? { link: s.link, style: s.to.style }
      : null;
  } catch {
    return null;
  }
}

export function forgetShared(): void {
  try {
    sessionStorage.removeItem(SHARED);
  } catch {
    /* ignore */
  }
}

interface Recent {
  slug: string;
  at: number;
}

/** Remembers an event this device has joined as a guest, so a later share can be sent to it. */
export function rememberEvent(slug: string, now = Date.now()): void {
  try {
    const rest = recentEvents(now).filter((r) => r.slug !== slug);
    localStorage.setItem(RECENT, JSON.stringify([{ slug, at: now }, ...rest].slice(0, 5)));
  } catch {
    /* ignore */
  }
}

/** Events joined in the last few hours, newest first. */
export function recentEvents(now = Date.now()): Recent[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT) ?? '[]') as unknown;
    if (!Array.isArray(v)) return [];
    return v.filter(
      (r): r is Recent =>
        typeof r === 'object' &&
        r !== null &&
        typeof (r as Recent).slug === 'string' &&
        typeof (r as Recent).at === 'number' &&
        now - (r as Recent).at < RECENT_MS,
    );
  } catch {
    return [];
  }
}
