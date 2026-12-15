/**
 * The lane's state: one JSON file and a media folder on the VPS (SOCIAL_DIR, default
 * /srv/qroove/social). Seen posts, the queue and what was published. Written atomically.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export interface QueuedPost {
  id: string;
  createdAt: string;
  slot: string; // ISO time it is due
  gag: string;
  styles: string[];
  source: { handle: string; permalink: string; mediaId: string } | null;
  caption: string;
  voice: number;
  frames: string[]; // file names in media/
  status: 'queued' | 'publishing' | 'published' | 'held' | 'failed' | 'check-instagram';
  igMediaId?: string;
  error?: string;
}

export interface State {
  seen: Record<string, string>; // media id -> first seen
  posts: QueuedPost[];
  /** Handles we have reposted, with the date: the same account at most once in 30 days. */
  credited: Record<string, string>;
  /** Gags used, newest last: the variety guard. */
  gags: string[];
}

/** Retention (privacy page, Instagram section): seen media ids 90 days, credited handles 30 days. */
export function prune(s: State, now: Date): State {
  const keep = (rec: Record<string, string>, days: number) =>
    Object.fromEntries(
      Object.entries(rec).filter(([, t]) => now.getTime() - new Date(t).getTime() < days * 864e5),
    );
  return { ...s, seen: keep(s.seen, 90), credited: keep(s.credited, 30) };
}

export const socialDir = (env = process.env) => env.SOCIAL_DIR ?? '/srv/qroove/social';

export function load(dir = socialDir()): State {
  const f = join(dir, 'state.json');
  if (!existsSync(f)) return { seen: {}, posts: [], credited: {}, gags: [] };
  return JSON.parse(readFileSync(f, 'utf8')) as State;
}

export function save(s: State, dir = socialDir()): void {
  mkdirSync(dir, { recursive: true });
  const f = join(dir, 'state.json');
  writeFileSync(`${f}.tmp`, JSON.stringify(s, null, 2));
  renameSync(`${f}.tmp`, f);
}

export function mediaDir(dir = socialDir()): string {
  const m = join(dir, 'media');
  mkdirSync(m, { recursive: true });
  return m;
}
