/** Render each gag with sample words to out/samples (a contact sheet per gag). */
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildScene, GAGS, type GagId } from '../src/mascot/scenes.js';
import { closeBrowser, renderScene } from '../src/edge/render.js';

const SAMPLE: Record<GagId, Record<string, string>> = {
  'octo-dj': {
    open: 'Running the music at a social be like',
    ask1: 'one more bachata?',
    ask2: 'play my song next!',
    mid: 'Fifty requests, one pair of hands, and you never get a dance.',
    turn: 'Let the queue take the requests. You take the floor.',
  },
  'shoulder-tap': {
    open: 'Three songs into the best dance of the night…',
    beat: '*tap tap*',
    ask: 'can you put on my song?',
    fallout: 'Your partner, mid-turn. Gone.',
    turn: 'Requests go in the queue. The dance stays on the floor.',
  },
  hog: {
    open: 'Someone found the request button',
    mid: 'Nine bachatas in a row, and the salseros start drifting to the bar.',
    turn: 'Salsa, bachata, swing. Everyone gets a turn.',
  },
};
const out = process.argv[2] ?? 'out/samples';
mkdirSync(out, { recursive: true });
for (const gag of Object.keys(GAGS) as GagId[]) {
  const scene = buildScene(gag, ['salsa', 'bachata', 'wcs']);
  const r = await renderScene(scene, SAMPLE[gag], { handle: 'example.socials' });
  r.frames.forEach((f, i) => writeFileSync(`${out}/${gag}-${i + 1}.jpg`, f.jpeg));
  console.log(gag, r.problems.length ? r.problems : 'ok');
}
await closeBrowser();
