/** Compose one post from a sample source without posting or scoring (voice stubbed): node scripts/dry-run.ts <outdir> [gag] */
import { mkdirSync, writeFileSync } from 'node:fs';
import { liveLlm } from '../src/compose/llm.js';
import { compose, judge } from '../src/compose/write.js';
import { closeBrowser } from '../src/edge/render.js';
import type { GagId } from '../src/mascot/scenes.js';

const out = process.argv[2] ?? 'out/dry';
mkdirSync(out, { recursive: true });
const sample = {
  id: 'dry',
  handle: 'example.salsa.social',
  permalink: 'https://www.instagram.com/p/example/',
  timestamp: new Date().toISOString(),
  likes: 120,
  comments: 30,
  via: 'dry-run',
  caption:
    process.env.DRY_CAPTION ??
    'Friday salsa & bachata social! Shoutout to our DJ who took 60 requests last week and still never got a single dance 😅 Who else has had the DJ booth turn into a request queue? #salsasocial #bachata',
};
const llm = liveLlm();
const j = await judge(llm, sample);
if (process.argv[3]) j.gag = process.argv[3] as GagId;
console.log('judge', j);
const r = await compose({ llm, voice: async () => 0 }, sample, j);
if (r.draft) {
  r.draft.rendered.frames.forEach((f, i) => writeFileSync(`${out}/f${i + 1}.jpg`, f.jpeg));
  writeFileSync(`${out}/caption.txt`, r.draft.caption);
  console.log(r.draft.text, '\n---\n' + r.draft.caption);
} else console.log('dropped', r.dropped);
await closeBrowser();
