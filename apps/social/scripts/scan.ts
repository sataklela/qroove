/**
 * The daily scan (08:00 London, cron on the VPS). Off unless QROOVE_IG_SCAN=1.
 * Reads sources, filters (tree B), judges fit (tree C), composes and renders (trees D, L, M),
 * and queues at most one post for the next slot (tree F). Posts nothing itself.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { prefilter } from '../src/compose/fit.js';
import { liveLlm } from '../src/compose/llm.js';
import { liveVoice } from '../src/compose/voice.js';
import { compose, judge, type Judgement } from '../src/compose/write.js';
import { closeBrowser } from '../src/edge/render.js';
import { GAGS, type GagId } from '../src/mascot/scenes.js';
import { nextSlot } from '../src/schedule.js';
import {
  fromAccount,
  fromHashtag,
  type Candidate,
  type GraphEnv,
} from '../src/source/instagram.js';
import { load, mediaDir, prune, save, type State } from '../src/store.js';

const env = process.env;
if (env.QROOVE_IG_SCAN !== '1') {
  console.log('[scan] off (QROOVE_IG_SCAN is not 1)');
  process.exit(0);
}

const sources = JSON.parse(
  readFileSync(new URL('../data/sources.json', import.meta.url), 'utf8'),
) as { accounts: string[]; hashtags: string[]; optOut: string[] };
const now = new Date();
const state: State = load();
const pending = state.posts.filter((p) => p.status === 'queued');
if (pending.length) {
  console.log(`[scan] ${pending.length} post(s) already queued; nothing to do`);
  process.exit(0);
}

const llm = liveLlm();
const voice = liveVoice();
const optOut = new Set(sources.optOut.map((h) => h.toLowerCase()));
const recentGags = state.gags.slice(-2);
const recentlyCredited = (h: string) => {
  const t = state.credited[h.toLowerCase()];
  return t !== undefined && now.getTime() - new Date(t).getTime() < 30 * 864e5;
};

async function candidates(): Promise<Candidate[]> {
  if (!env.IG_FB_TOKEN || !env.IG_FB_USER_ID) {
    console.log('[scan] no IG_FB_TOKEN / IG_FB_USER_ID: no sources read');
    return [];
  }
  const g: GraphEnv = { token: env.IG_FB_TOKEN, userId: env.IG_FB_USER_ID };
  const all: Candidate[] = [];
  for (const a of sources.accounts)
    all.push(
      ...(await fromAccount(g, a).catch((e) => (console.error('[scan]', a, e.message), []))),
    );
  for (const t of sources.hashtags)
    all.push(
      ...(await fromHashtag(g, t).catch((e) => (console.error('[scan] #' + t, e.message), []))),
    );
  return all;
}

function varied(j: Judgement): Judgement {
  if (!recentGags.includes(j.gag)) return j;
  const other = (Object.keys(GAGS) as GagId[]).find((g) => !recentGags.includes(g));
  return other ? { ...j, gag: other } : j;
}

const ORIGINAL_ANGLES = [
  'The DJ at a social spends the night taking requests instead of dancing.',
  'Being tapped on the shoulder for a song request mid-dance.',
  'One style taking over the night while everyone else waits for theirs.',
];

async function run(): Promise<void> {
  const seen = new Set(Object.keys(state.seen));
  const found = await candidates();
  const fits = found
    .map((c) => ({ c, f: prefilter(c, seen, now) }))
    .filter(
      ({ c, f }) => f.ok && !optOut.has(c.handle.toLowerCase()) && !recentlyCredited(c.handle),
    )
    .sort((a, b) => b.f.weight - a.f.weight);
  for (const c of found) state.seen[c.id] ??= now.toISOString();
  console.log(`[scan] ${found.length} read, ${fits.length} through the filter`);

  let chosen: { c: Candidate | null; j: Judgement } | undefined;
  for (const { c, f } of fits.slice(0, 6)) {
    const j = await judge(llm, c).catch((e) => (console.error('[scan] judge', e.message), null));
    if (!j) continue;
    console.log(`[scan] @${c.handle} fit ${j.fit} safe ${j.safe}: ${j.reason}`);
    if (j.safe && j.fit >= 0.6) {
      chosen = { c, j: varied({ ...j, styles: j.styles.length ? j.styles : f.styles }) };
      break;
    }
  }
  if (!chosen && env.QROOVE_IG_ORIGINALS === '1') {
    const k = state.posts.length % ORIGINAL_ANGLES.length;
    const gag = (Object.keys(GAGS) as GagId[])[k]!;
    chosen = {
      c: null,
      j: varied({
        fit: 1,
        styles: ['salsa', 'bachata', 'wcs'],
        gag,
        angle: ORIGINAL_ANGLES[k]!,
        safe: true,
        reason: 'original',
      }),
    };
  }
  if (!chosen) {
    console.log('[scan] nothing to post today');
    return;
  }
  const r = await compose({ llm, voice }, chosen.c, chosen.j);
  if (!r.draft) {
    console.log(`[scan] dropped: ${r.dropped}`);
    return;
  }
  const d = r.draft;
  const id = `${now.toISOString().slice(0, 10)}-${d.gag}`;
  const dir = mediaDir();
  const frames = d.rendered.frames.map((f, i) => {
    const name = `${id}-${i + 1}.jpg`;
    writeFileSync(join(dir, name), f.jpeg);
    return name;
  });
  const slot = nextSlot(
    now,
    state.posts.map((p) => p.slot),
  );
  state.posts.push({
    id,
    createdAt: now.toISOString(),
    slot: slot.toISOString(),
    gag: d.gag,
    styles: d.styles,
    source: chosen.c
      ? { handle: chosen.c.handle, permalink: chosen.c.permalink, mediaId: chosen.c.id }
      : null,
    caption: d.caption,
    voice: d.voice,
    frames,
    status: 'queued',
  });
  state.gags.push(d.gag);
  if (chosen.c) state.credited[chosen.c.handle.toLowerCase()] = now.toISOString();
  console.log(`[scan] queued ${id} for ${slot.toISOString()} (voice ${d.voice.toFixed(2)})`);
}

try {
  await run();
} finally {
  save(prune(state, now));
  await closeBrowser();
}
