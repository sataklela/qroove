/**
 * Qroovy: the Q from the logo, a ring of toasted dough with a rasta-striped rim, headphones,
 * and a tail that is also an arm. Drawn by code on a pixel grid (one unit = one logo pixel).
 * Every pose is data (face, arms, legs, extras), so a scene asks for "sweating, eight arms"
 * and code does the drawing. Design tree: docs/src/knowledge/instagram-dance-lane.md, tree M.
 */
import { Pixels } from './pixel.js';

export const PAL = {
  ink: '#1c120a',
  dough: '#c98a3a',
  doughLight: '#e3aa55',
  doughDeep: '#9c6526',
  crumb: '#7a4a1a',
  red: '#d9452b',
  yellow: '#f2c230',
  green: '#4f9e36',
  phones: '#3a2a18',
  cup: '#d7a63c',
  skin: '#e7b062',
  tongue: '#e0607a',
  sweat: '#6cc4ff',
  white: '#fff8ea',
  blush: '#e7746a',
  heart: '#ff4f6d',
} as const;

export type Face =
  | 'cool' // shades, flat smile: the logo
  | 'happy' // ^ ^, open smile
  | 'tongue' // > <, tongue out: effort, mischief
  | 'sweat' // worried brows, wobbly mouth (add sweat: true)
  | 'shock' // O O, O mouth
  | 'dizzy' // x x, squiggle
  | 'love' // heart eyes
  | 'sleepy' // - -, small o
  | 'smug' // half-lidded, side smile
  | 'cry'; // tears

export type Hand = 'open' | 'fist' | 'point' | 'none';
export interface Arm {
  /** Where the arm leaves the body. */
  from: 'left' | 'right' | 'top-left' | 'top-right' | 'low-left' | 'low-right';
  /** Hand position, in qroovy units relative to the body's top-left. May be outside 0..32. */
  to: [number, number];
  hand?: Hand;
  /** Optional elbow, for bent arms. */
  via?: [number, number];
}

export type Legs = 'stand' | 'step' | 'kick' | 'tiptoe' | 'splits' | 'none';

export interface Pose {
  face: Face;
  arms?: Arm[];
  legs?: Legs;
  headphones?: boolean;
  sweat?: number; // number of drops, 0–4
  blush?: boolean;
  /** Tail as the logo draws it (reaching down-right). false hides it (a tail-less letter is an O). */
  tail?: boolean;
  flip?: boolean;
}

const CX = 16;
const CY = 17;
const RX = 11;
const RY = 12;
const IRX = 5;
const IRY = 5;
export const BODY = { w: 33, h: 34, cx: CX, cy: CY } as const;

const ATTACH: Record<Arm['from'], [number, number]> = {
  left: [CX - RX, CY + 1],
  right: [CX + RX, CY + 1],
  'top-left': [CX - RX + 3, CY - RY + 4],
  'top-right': [CX + RX - 3, CY - RY + 4],
  'low-left': [CX - RX + 2, CY + RY - 4],
  'low-right': [CX + RX - 2, CY + RY - 4],
};

const hash = (x: number, y: number) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 97;

function body(p: Pixels): void {
  for (let y = CY - RY; y <= CY + RY; y += 1)
    for (let x = CX - RX; x <= CX + RX; x += 1) {
      const dx = x - CX;
      const dy = y - CY;
      const e = (dx * dx) / (RX * RX) + (dy * dy) / (RY * RY);
      const dyi = dy - 3;
      const ei = (dx * dx) / (IRX * IRX) + (dyi * dyi) / (IRY * IRY);
      if (e > 1.02 || ei < 1) continue;
      let c: string = PAL.dough;
      if (dx + dy < -12) c = PAL.doughLight;
      if (dx + dy > 11) c = PAL.doughDeep;
      // the rasta rim on the left, as in the logo
      if (dx <= -RX + 2 && Math.abs(dy) <= 8)
        c = dy < -3 ? PAL.red : dy < 3 ? PAL.yellow : PAL.green;
      const h = hash(x, y);
      const inFace = dy < -3 && Math.abs(dx) < 8;
      if (!inFace && c !== PAL.red && c !== PAL.yellow && c !== PAL.green) {
        if (h < 6) c = PAL.crumb;
        else if (h === 7) c = PAL.red;
        else if (h === 8) c = PAL.green;
        else if (h === 9) c = PAL.yellow;
      }
      p.set(x, y, c);
    }
}

function tail(p: Pixels): void {
  // The Q's stroke: from inside the bowl, out to the lower right.
  p.line(CX + 2, CY + 3, CX + 11, CY + 12, PAL.dough, 4);
  p.line(CX + 1, CY + 2, CX + 10, CY + 11, PAL.doughLight, 1);
  p.line(CX + 4, CY + 5, CX + 12, CY + 13, PAL.doughDeep, 1);
}

const FACES: Record<Face, string[]> = {
  // 13 wide, 7 tall. e=ink, w=white glint, t=tongue, h=heart, s=sweat/tears
  cool: [
    'eeeeeeeeeeeee',
    'eweeeeeeweeee',
    'eeeee...eeeee',
    '.eee.....eee.',
    '.............',
    '....eeeeee...',
    '.....eeee....',
  ],
  happy: [
    '.............',
    '..ee.....ee..',
    '.e..e...e..e.',
    '.............',
    '...e.....e...',
    '....eeeee....',
    '.............',
  ],
  tongue: [
    '.e.......e...',
    '..ee...ee....',
    '....e.e......',
    '..ee...ee....',
    '.e.......e...',
    '..eeeeeeee...',
    '...tttt......',
  ],
  sweat: [
    'ee.........ee',
    '..ee.....ee..',
    '.............',
    '.ee.......ee.',
    '.ee.......ee.',
    '.............',
    '..e.e.e.e.e..',
  ],
  shock: [
    '..ee.....ee..',
    '.e..e...e..e.',
    '.e.we...e.we.',
    '..ee.....ee..',
    '.....eee.....',
    '....e...e....',
    '.....eee.....',
  ],
  dizzy: [
    '.e..e...e..e.',
    '..ee.....ee..',
    '..ee.....ee..',
    '.e..e...e..e.',
    '.............',
    '..e.e.e.e.e..',
    '...e.e.e.e...',
  ],
  love: [
    '.hh.hh.hh.hh.',
    'hhhhhhhhhhhhh',
    'hhhhh.hhhhh..',
    '.hhh...hhh...',
    '..h.....h....',
    '....eeeee....',
    '.....eee.....',
  ],
  sleepy: [
    '.............',
    '.............',
    '.eeee...eeee.',
    '.............',
    '.............',
    '.....eee.....',
    '.....eee.....',
  ],
  smug: [
    '.............',
    '.eeee...eeee.',
    '.eeee...eeee.',
    '..ee.....ee..',
    '.............',
    '......eeee...',
    '.....e.......',
  ],
  cry: [
    '..ee.....ee..',
    '.e..e...e..e.',
    '..ee.....ee..',
    '.s.........s.',
    '.s..eeeee..s.',
    '.s.e.....e.s.',
    '.s.........s.',
  ],
};

function face(p: Pixels, f: Face, blush: boolean): void {
  const rows = FACES[f];
  const x0 = CX - 6;
  const y0 = CY - RY + 2;
  p.sprite(x0, y0, rows, {
    e: PAL.ink,
    w: PAL.white,
    m: PAL.ink,
    t: PAL.tongue,
    h: PAL.heart,
    s: PAL.sweat,
  });
  if (blush) {
    p.rect(x0 - 1, y0 + 3, 2, 1, PAL.blush);
    p.rect(x0 + 12, y0 + 3, 2, 1, PAL.blush);
  }
}

function headphones(p: Pixels): void {
  // band
  for (let x = CX - RX + 1; x <= CX + RX - 1; x += 1) {
    const dx = (x - CX) / RX;
    const y = Math.round(CY - RY - 2 + dx * dx * 6);
    p.rect(x, y, 1, 2, PAL.phones);
  }
  // cups
  p.rect(CX - RX - 2, CY - 6, 4, 7, PAL.cup);
  p.rect(CX - RX - 2, CY - 6, 1, 7, PAL.phones);
  p.rect(CX + RX - 1, CY - 6, 4, 7, PAL.cup);
  p.rect(CX + RX + 2, CY - 6, 1, 7, PAL.phones);
}

function hand(p: Pixels, x: number, y: number, kind: Hand): void {
  if (kind === 'none') return;
  if (kind === 'point') {
    p.rect(x - 1, y - 1, 3, 3, PAL.skin);
    p.rect(x + 2, y, 2, 1, PAL.skin);
    return;
  }
  p.rect(x - 1, y - 1, 3, 3, PAL.skin);
  if (kind === 'open') {
    p.set(x - 2, y - 2, PAL.skin);
    p.set(x, y - 2, PAL.skin);
    p.set(x + 2, y - 2, PAL.skin);
  }
}

function arm(p: Pixels, a: Arm): void {
  const [sx, sy] = ATTACH[a.from];
  const [tx, ty] = a.to;
  if (a.via) {
    p.line(sx, sy, a.via[0], a.via[1], PAL.doughDeep, 2);
    p.line(a.via[0], a.via[1], tx, ty, PAL.doughDeep, 2);
  } else p.line(sx, sy, tx, ty, PAL.doughDeep, 2);
  hand(p, tx, ty, a.hand ?? 'open');
}

function legs(p: Pixels, l: Legs): void {
  const base = CY + RY;
  const shoe = (x: number, y: number, flip = false) => p.rect(flip ? x - 2 : x, y, 4, 2, PAL.ink);
  switch (l) {
    case 'none':
      return;
    case 'stand':
      p.rect(CX - 5, base, 2, 4, PAL.doughDeep);
      p.rect(CX + 3, base, 2, 4, PAL.doughDeep);
      shoe(CX - 7, base + 4);
      shoe(CX + 3, base + 4);
      return;
    case 'step':
      p.line(CX - 4, base, CX - 9, base + 4, PAL.doughDeep, 2);
      p.rect(CX + 3, base, 2, 4, PAL.doughDeep);
      shoe(CX - 12, base + 4);
      shoe(CX + 3, base + 4);
      return;
    case 'kick':
      p.rect(CX - 5, base, 2, 4, PAL.doughDeep);
      p.line(CX + 4, base, CX + 11, base + 1, PAL.doughDeep, 2);
      shoe(CX - 7, base + 4);
      p.rect(CX + 11, base - 1, 2, 4, PAL.ink);
      return;
    case 'tiptoe':
      p.rect(CX - 4, base, 2, 5, PAL.doughDeep);
      p.rect(CX + 2, base, 2, 5, PAL.doughDeep);
      p.rect(CX - 4, base + 5, 2, 2, PAL.ink);
      p.rect(CX + 2, base + 5, 2, 2, PAL.ink);
      return;
    case 'splits':
      p.line(CX - 4, base - 1, CX - 15, base + 2, PAL.doughDeep, 2);
      p.line(CX + 4, base - 1, CX + 15, base + 2, PAL.doughDeep, 2);
      p.rect(CX - 18, base + 1, 3, 2, PAL.ink);
      p.rect(CX + 15, base + 1, 3, 2, PAL.ink);
      return;
  }
}

function drops(p: Pixels, n: number): void {
  const spots: [number, number][] = [
    [CX + RX + 2, CY - RY + 2],
    [CX - RX - 3, CY - RY + 3],
    [CX + RX + 5, CY - RY + 6],
    [CX - RX - 6, CY - RY],
  ];
  for (const [x, y] of spots.slice(0, n)) {
    p.set(x, y, PAL.sweat);
    p.rect(x - 1, y + 1, 3, 2, PAL.sweat);
    p.set(x, y + 3, PAL.sweat);
    p.set(x - 1, y + 1, PAL.white);
  }
}

/** Draw qroovy into a fresh canvas, local coordinates (the body box is 0..32 × 0..33). */
export function qroovy(pose: Pose): Pixels {
  const p = new Pixels();
  const arms = pose.arms ?? [];
  // arms behind the body first when they start from its back (top attachments), others after
  for (const a of arms.filter((a) => a.from.startsWith('top'))) arm(p, a);
  legs(p, pose.legs ?? 'stand');
  body(p);
  if (pose.tail !== false) tail(p);
  face(p, pose.face, pose.blush ?? false);
  if (pose.headphones !== false) headphones(p);
  for (const a of arms.filter((a) => !a.from.startsWith('top'))) arm(p, a);
  p.outline(PAL.ink);
  drops(p, pose.sweat ?? 0);
  if (!pose.flip) return p;
  const f = new Pixels();
  f.stamp(p, 0, 0, true, BODY.w);
  return f;
}
