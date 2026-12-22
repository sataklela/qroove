import { describe, expect, it } from 'vitest';
import type { Llm } from '../src/compose/llm.js';
import { compose, type Judgement } from '../src/compose/write.js';

const j: Judgement = {
  fit: 0.9,
  styles: ['salsa', 'bachata', 'wcs'],
  gag: 'hog',
  angle: 'one style takes over',
  safe: true,
  reason: 'test',
};
const words = JSON.stringify({
  slots: {
    open: 'Someone found the button',
    mid: 'Nine bachatas in a row.',
    turn: 'Everyone gets a turn.',
  },
  caption: 'One style ran all night. Next week the queue takes turns.',
});
const ok = JSON.stringify({ pass: true, words: [], drawing: [] });
const bad = JSON.stringify({ pass: false, words: [], drawing: ['an arm overlaps the text'] });

/** Writer calls return words; review calls (with images) return the given verdicts in order. */
function fake(verdicts: string[]): Llm & { reviews: number } {
  const o = {
    reviews: 0,
    async claude(x: { images?: unknown[] }) {
      if (!x.images) return words;
      o.reviews += 1;
      return verdicts.shift() ?? ok;
    },
  };
  return o;
}
const render = (async () => ({ frames: [{ jpeg: Buffer.from('x') }], problems: [] })) as never;

describe('compose: drawing review', () => {
  it('a drawing objection the second review does not share is not a drop', async () => {
    const llm = fake([bad, ok]);
    const r = await compose({ llm, voice: async () => 0, render }, null, j);
    expect(r.dropped).toBeUndefined();
    expect(r.draft).toBeDefined();
    expect(llm.reviews).toBe(2);
  });
  it('two reviews that both object to the drawing drop the day', async () => {
    const llm = fake([bad, bad]);
    const r = await compose({ llm, voice: async () => 0, render }, null, j);
    expect(r.dropped).toMatch(/^drawing/);
  });
});
