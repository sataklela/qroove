import { describe, expect, it } from 'vitest';
import { buildCaption, proseOf, FORBIDDEN } from '../src/compose/caption.js';
import { prefilter, stylesOf } from '../src/compose/fit.js';
import { buildScene, FW, GAGS, rotation, type GagId } from '../src/mascot/scenes.js';
import { qroovy } from '../src/mascot/qroovy.js';
import { nextSlot, isLate } from '../src/schedule.js';
import type { Candidate } from '../src/source/instagram.js';

const c = (over: Partial<Candidate> = {}): Candidate => ({
  id: '1',
  handle: 'socials.example',
  permalink: 'https://www.instagram.com/p/x/',
  caption: 'Salsa social tonight, DJ taking requests!',
  timestamp: '2026-12-10T20:00:00Z',
  likes: 40,
  comments: 5,
  via: 'tag:salsasocial',
  ...over,
});
const now = new Date('2026-12-11T08:00:00Z');

describe('fit (tree B)', () => {
  it('finds styles, preferred first', () => {
    expect(stylesOf('tango then west coast swing and bachata')).toEqual([
      'bachata',
      'wcs',
      'tango',
    ]);
    expect(stylesOf('meringue night')).toEqual(['merengue']);
  });
  it('keeps a recent social post with a covered style', () =>
    expect(prefilter(c(), new Set(), now).ok).toBe(true));
  it('drops seen, old, off-limits, uncredited and off-style posts', () => {
    expect(prefilter(c(), new Set(['1']), now).why).toBe('seen');
    expect(prefilter(c({ timestamp: '2026-10-01T00:00:00Z' }), new Set(), now).why).toBe('too old');
    expect(prefilter(c({ caption: 'kids salsa social' }), new Set(), now).why).toBe('off limits');
    expect(prefilter(c({ handle: '' }), new Set(), now).why).toBe('no author to credit');
    expect(prefilter(c({ caption: 'hip hop social with a DJ' }), new Set(), now).why).toBe(
      'no covered style',
    );
  });
  it('weights salsa above tango', () => {
    expect(prefilter(c(), new Set(), now).weight).toBeGreaterThan(
      prefilter(c({ caption: 'tango milonga tonight' }), new Set(), now).weight,
    );
  });
});

describe('caption (tree D)', () => {
  const cap = buildCaption({
    prose: 'Requests go in the queue.',
    styles: ['salsa', 'wcs'],
    credit: { handle: 'socials.example', permalink: 'https://www.instagram.com/p/x/' },
  });
  it('credits, links, and leads the tags with #qroove', () => {
    expect(cap).toContain('Inspired by @socials.example: https://www.instagram.com/p/x/');
    expect(cap.split('\n\n').at(-1)!.startsWith('#qroove #salsa #westcoastswing')).toBe(true);
  });
  it('scores only our prose', () => expect(proseOf(cap)).toBe('Requests go in the queue.'));
  it('refuses calls to action and emoji', () => {
    expect(FORBIDDEN.test('link in bio')).toBe(true);
    expect(FORBIDDEN.test('so good 🎶')).toBe(true);
    expect(FORBIDDEN.test('The queue takes turns.')).toBe(false);
  });
});

describe('scenes (tree M)', () => {
  it('every gag fills its frames and has a slot on each', () => {
    for (const g of Object.keys(GAGS) as GagId[]) {
      const s = buildScene(g, ['salsa', 'bachata']);
      expect(s.grounds).toHaveLength(s.frames);
      for (let f = 0; f < s.frames; f += 1) expect(s.slots.some((x) => x.frame === f)).toBe(true);
      for (const x of s.slots) expect(Math.floor(x.x / FW)).toBe(x.frame);
    }
  });
  it('something crosses a seam in every gag (a world layer spans two frames)', () => {
    for (const g of Object.keys(GAGS) as GagId[]) {
      const s = buildScene(g, ['salsa']);
      const crosses = s.layers.some((l) => {
        if (l.frame !== undefined) return false;
        const xs = [...l.pix.cells.keys()].map((k) => l.x + Number(k.split(',')[0]) * l.scale);
        return new Set(xs.map((x) => Math.floor(x / FW))).size > 1;
      });
      expect(crosses).toBe(true);
    }
  });
  it('rotation never runs one style twice', () => {
    const r = rotation(['bachata'], 6);
    r.forEach((s, i) => i && expect(s).not.toBe(r[i - 1]));
  });
  it('qroovy draws every face', () => {
    for (const face of [
      'cool',
      'happy',
      'tongue',
      'sweat',
      'shock',
      'dizzy',
      'love',
      'sleepy',
      'smug',
      'cry',
    ] as const)
      expect(qroovy({ face }).cells.size).toBeGreaterThan(400);
  });
});

describe('schedule (tree F)', () => {
  it('posts Tue-Fri 09:00, Sat 17:30, Sun 13:00 London', () => {
    const s = nextSlot(new Date('2026-12-11T08:00:00Z'), []); // Friday 08:00
    expect(s.toISOString()).toBe('2026-12-11T09:00:00.000Z');
    expect(nextSlot(new Date('2026-12-11T10:00:00Z'), []).toISOString()).toBe(
      '2026-12-12T17:30:00.000Z',
    ); // Sat, getting ready for the night
    expect(nextSlot(new Date('2026-12-12T18:00:00Z'), []).toISOString()).toBe(
      '2026-12-13T13:00:00.000Z',
    ); // Sun, recovering
    expect(nextSlot(new Date('2026-12-13T14:00:00Z'), []).toISOString()).toBe(
      '2026-12-15T09:00:00.000Z',
    ); // Sun past, Monday off, so Tue
    expect(nextSlot(new Date('2026-06-02T07:00:00Z'), []).toISOString()).toBe(
      '2026-06-02T08:00:00.000Z',
    ); // BST
  });
  it('skips a taken day and holds a late post', () => {
    expect(
      nextSlot(new Date('2026-12-11T08:00:00Z'), ['2026-12-11T09:00:00.000Z']).toISOString(),
    ).toBe('2026-12-12T17:30:00.000Z');
    expect(isLate('2026-12-11T09:00:00Z', new Date('2026-12-11T22:00:00Z'))).toBe(true);
  });
});

describe('publishing with a Facebook-Login token (new Meta apps)', () => {
  it('uses graph.facebook.com and the IG account id instead of me', async () => {
    const { publishCarousel } = await import('../src/publish/instagram.js');
    const urls: string[] = [];
    let n = 0;
    const fetchImpl = (async (u: string | URL) => {
      urls.push(String(u));
      const body = String(u).includes('fields=status_code')
        ? { status_code: 'FINISHED' }
        : { id: `c${(n += 1)}` };
      return new Response(JSON.stringify(body), { status: 200 });
    }) as typeof fetch;
    const id = await publishCarousel(
      { token: 't', igUserId: '1784', fetchImpl, wait: async () => {} },
      ['https://x/a.jpg', 'https://x/b.jpg'],
      'caption',
    );
    expect(id).toMatch(/^c\d+$/);
    const posts = urls.filter((u) => !u.includes('fields='));
    expect(posts.every((u) => u.startsWith('https://graph.facebook.com/v24.0/1784/'))).toBe(true);
    expect(posts.at(-1)).toContain('/1784/media_publish');
  });
});

describe('retention', () => {
  it('drops seen ids after 90 days and credited handles after 30', async () => {
    const { prune } = await import('../src/store.js');
    const now = new Date('2027-03-01T00:00:00Z');
    const ago = (d: number) => new Date(now.getTime() - d * 864e5).toISOString();
    const s = prune(
      {
        seen: { old: ago(91), fresh: ago(89) },
        credited: { a: ago(31), b: ago(29) },
        posts: [],
        gags: [],
      },
      now,
    );
    expect(Object.keys(s.seen)).toEqual(['fresh']);
    expect(Object.keys(s.credited)).toEqual(['b']);
  });
});
