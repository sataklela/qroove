/**
 * Pixel props for qroovy's world: decks, vinyl, phones, song cards, the dance partner, notes,
 * speech bubbles, the QR card. All drawn into a Pixels canvas at a given cell position.
 */
import { Pixels } from './pixel.js';
import qrcode from 'qrcode-generator';
import { BRAND } from '@qroove/config';
import { PAL } from './qroovy.js';

const BRAND_URL = BRAND.siteUrl;

export const STYLE_COLOURS: Record<string, string> = {
  salsa: '#ef4444',
  bachata: '#3b82f6',
  'cha-cha': '#d97706',
  mambo: '#ef4444',
  rumba: '#a855f7',
  merengue: '#10b981',
  reggaeton: '#ec4899',
  tango: '#b91c1c',
  wcs: '#14b8a6',
  'lindy hop': '#14b8a6',
  ceroc: '#14b8a6',
  swing: '#14b8a6',
};

/** A turntable deck, 14×8 cells. */
export function deck(p: Pixels, x: number, y: number, spin = 0): void {
  p.rect(x, y + 2, 14, 6, '#2b2433');
  p.rect(x, y + 2, 14, 1, '#4a3f57');
  p.disc(x + 5, y + 2, 3, PAL.ink);
  p.set(x + 5, y + 2, PAL.red);
  p.set(x + 5 + ((spin % 3) - 1) * 2, y + 1, '#5a5266');
  p.rect(x + 10, y + 4, 2, 2, '#f5a524');
  p.rect(x + 1, y + 7, 12, 1, '#17141e');
}

export function vinyl(p: Pixels, cx: number, cy: number, r: number, label: string = PAL.red): void {
  p.disc(cx, cy, r, PAL.ink);
  for (let k = 2; k < r; k += 2)
    for (let a = 0; a < 360; a += 360 / (k * 7)) {
      const t = (a * Math.PI) / 180;
      if ((a / 10) % 3 < 1) p.set(cx + Math.cos(t) * k, cy + Math.sin(t) * k, '#3a3242');
    }
  p.disc(cx, cy, Math.max(1, Math.round(r / 3)), label);
  p.set(cx, cy, PAL.ink);
}

/** A phone held up, 7×12 cells; `screen` colours it (a song's style). */
export function phone(p: Pixels, x: number, y: number, screen = '#6c63ff'): void {
  p.rect(x, y, 7, 12, PAL.ink);
  p.rect(x + 1, y + 1, 5, 9, screen);
  p.rect(x + 2, y + 3, 3, 1, PAL.white);
  p.rect(x + 2, y + 5, 2, 1, PAL.white);
  p.set(x + 3, y + 11, '#5a5266');
}

/** A song card in the queue, 22×7 cells, filled with its style colour; the template writes the style name. */
export const CARD_W = 22;
export function card(p: Pixels, x: number, y: number, style: string, needle = false): void {
  const c = STYLE_COLOURS[style] ?? '#8b8599';
  p.rect(x + 1, y, CARD_W - 2, 7, c);
  p.rect(x, y + 1, CARD_W, 5, c);
  p.rect(x + 2, y + 2, 3, 3, PAL.white); // album square
  p.rect(x + 3, y + 3, 1, 1, c); // with a record hole, so it reads as a record, not an empty box
  if (needle) p.rect(x - 2, y - 1, 1, 9, '#f5a524');
}

export function note(p: Pixels, x: number, y: number, c: string = PAL.yellow): void {
  p.rect(x, y + 4, 3, 2, c);
  p.rect(x + 2, y, 1, 5, c);
  p.rect(x + 3, y, 2, 1, c);
}

/** Pixel speech bubble frame; the template writes text into it. Tail points down-left or down-right. */
export function bubble(
  p: Pixels,
  x: number,
  y: number,
  w: number,
  h: number,
  tail: 'left' | 'right' = 'left',
): void {
  p.rect(x + 1, y, w - 2, h, PAL.white);
  p.rect(x, y + 1, w, h - 2, PAL.white);
  const tx = tail === 'left' ? x + 3 : x + w - 6;
  p.rect(tx, y + h, 3, 1, PAL.white);
  p.rect(tail === 'left' ? tx : tx + 2, y + h + 1, 1, 2, PAL.white);
}

/** The dance partner: a little pixel dancer in a swirl skirt. ~14×26 cells. */
export function partner(
  p: Pixels,
  x: number,
  y: number,
  dress: string = PAL.red,
  pose: 'dance' | 'spin' | 'fall' = 'dance',
): void {
  const skin = '#8d5a3b';
  const hair = PAL.ink;
  const rows =
    pose === 'fall'
      ? [
          '..ss..........',
          '.ssss.........',
          '..ss..........',
          'a.ddd.........',
          '.adddd........',
          '..dddddd......',
          '..ddddddddd...',
          '....d..ddddd..',
          '....l.....ddd.',
          '...l.......ll.',
          '..ff.........f',
        ]
      : [
          '.....hhh......',
          '....hhhhh.....',
          '....hssshh....',
          '....sssss.....',
          '.....sss......',
          pose === 'spin' ? 'a...ddddd...a.' : '.a..ddddd.....',
          pose === 'spin' ? '.aa.ddddd..a..' : '..a.ddddd..a..',
          '...addddda.a..',
          '.....ddd...a..',
          '....ddddd.....',
          '...ddddddd....',
          '..ddddddddd...',
          pose === 'spin' ? 'ddddddddddddd.' : '.ddddddddddd..',
          pose === 'spin' ? '.ddddddddddd..' : 'ddddddddddddd.',
          '.....l..l.....',
          '.....l..l.....',
          '.....l...l....',
          '....ff...ff...',
        ];
  p.sprite(x, y, rows, { h: hair, s: skin, a: skin, d: dress, l: skin, f: PAL.ink });
}

/** A real, scannable QR card for a URL (the Qroove site by default). Returns its size in cells. */
export function qrCard(p: Pixels, x: number, y: number, url = BRAND_URL): number {
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  const n = qr.getModuleCount();
  const size = n + 4; // quiet zone of 2
  p.rect(x, y, size, size, PAL.white);
  for (let j = 0; j < n; j += 1)
    for (let i = 0; i < n; i += 1) if (qr.isDark(j, i)) p.set(x + 2 + i, y + 2 + j, PAL.ink);
  return size;
}

/** A hand reaching in from off-frame, tapping: `dir` is where the arm comes from. */
export function tapHand(
  p: Pixels,
  x: number,
  y: number,
  dir: 'right' | 'left' = 'right',
  length = 14,
): void {
  const s = dir === 'right' ? 1 : -1;
  p.line(x + s * 2, y, x + s * length, y + 2, '#5b3d2a', 1); // as thin as the other dancers' arms
  p.rect(x - 1, y - 1, 3, 3, '#8d5a3b');
  p.rect(x - 1 - s * 2, y - 1, 2, 1, '#8d5a3b'); // tapping finger
}

export function motion(p: Pixels, x: number, y: number, len: number, dir: 1 | -1 = 1): void {
  for (let k = 0; k < 3; k += 1)
    p.rect(dir > 0 ? x : x - len, y + k * 3, len - k * 2, 1, '#ffffff55');
}
