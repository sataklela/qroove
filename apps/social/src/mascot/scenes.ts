/**
 * Gags: qroovy's comic sequences (tree M in docs/src/knowledge/instagram-dance-lane.md).
 * A gag lays out a world canvas of N frames (N × 1080 wide, 1350 high) that crosses its seams,
 * plus per-frame state (a ground switch, a removed character). The model never sets geometry:
 * it picks a gag and writes the words for its named slots. Code draws every pixel.
 */
import { Pixels } from './pixel.js';
import { qroovy, type Arm, type Face } from './qroovy.js';
import {
  CARD_W,
  bubble,
  card,
  deck,
  note,
  partner,
  phone,
  qrCard,
  STYLE_COLOURS,
  tapHand,
  vinyl,
} from './props.js';

export const FW = 1080;
export const FH = 1350;
export const NIGHT = '#0f0d14';
export const PAPER = '#f7f2e8';
export const GOLD = '#f5a524';

export interface Layer {
  pix: Pixels;
  scale: number;
  x: number;
  y: number;
  /** Drawn only inside this frame (a state layer). Undefined: part of the world, crosses seams. */
  frame?: number | undefined;
}

export type SlotKind = 'display' | 'body' | 'bubble' | 'credit';
export interface Slot {
  id: string;
  kind: SlotKind;
  frame: number;
  /** World px. */
  x: number;
  y: number;
  w: number;
  h?: number;
  align?: 'left' | 'center' | 'right';
  maxChars: number;
  /** What the words in this slot are for, told to the writer. */
  brief: string;
}

export interface Label {
  x: number;
  y: number;
  text: string;
  colour: string;
  size: number;
}

export interface Scene {
  gag: GagId;
  frames: number;
  grounds: string[];
  layers: Layer[];
  slots: Slot[];
  labels: Label[];
}

export const GAGS = {
  'octo-dj': {
    frames: 3,
    premise:
      'The person running the music at a social takes requests from everyone at once: eight arms, five decks, phones in their face. Then a shared queue takes the requests instead.',
    fits: ['requests', 'dj workload', 'organiser burnout', 'who controls the music'],
  },
  'shoulder-tap': {
    frames: 4,
    premise:
      'Qroovy is mid-dance when someone taps their shoulder to ask for the next song; the partner spins off the edge of the frame. Then guests add songs from their own phones and the dance carries on.',
    fits: [
      'being interrupted while dancing',
      'requests at the booth',
      'the dj never gets to dance',
    ],
  },
  hog: {
    frames: 3,
    premise:
      'One phone floods the queue with the same style, card after card across the frames. Then the queue takes turns: salsa, bachata, swing, in rotation.',
    fits: ['one style dominating', 'someone hogging the music', 'fairness between styles'],
  },
} as const;
export type GagId = keyof typeof GAGS;

const unit = (sx: number, scale: number, p: number) => (p - sx) / scale;

function layer(pix: Pixels, scale: number, x: number, y: number, frame?: number): Layer {
  return { pix, scale, x, y, frame };
}

function cardLabels(labels: Label[], x: number, y: number, scale: number, style: string): void {
  labels.push({
    x: x + 6 * scale,
    y: y + 1.4 * scale,
    text: style.toUpperCase(),
    colour: '#ffffff',
    size: 30,
  });
}

/** The DJ with eight arms. Styles: the source post's styles, most preferred first. */
function octoDj(styles: string[]): Scene {
  const layers: Layer[] = [];
  const labels: Label[] = [];
  const S = 16;
  const qx = 90;
  const qy = 600;
  // decks on frame 2, one with a vinyl lifted
  const decks = new Pixels();
  const deckSpots: [number, number][] = [
    [1230, 520],
    [1540, 600],
    [1720, 800],
    [1300, 870],
    [1600, 1010],
  ];
  const DS = 10;
  deckSpots.forEach(([x, y], i) => deck(decks, (x - 1200) / DS, (y - 300) / DS, i));
  layers.push(layer(decks, DS, 1200, 300));
  // arms to each deck, plus three waving phones
  const arms: Arm[] = deckSpots.map(([x, y], i) => ({
    from: i % 2 ? 'top-right' : 'right',
    to: [Math.round(unit(qx, S, x - 6)), Math.round(unit(qy, S, y + 50))],
    via: [Math.round(unit(qx, S, 900 + i * 25)), Math.round(unit(qy, S, 420 + i * 120))],
    hand: 'fist',
  }));
  arms.push(
    { from: 'top-left', to: [0, -8], hand: 'open', via: [3, -3] },
    { from: 'left', to: [-1, 6], hand: 'open' },
    { from: 'top-right', to: [25, -9], hand: 'point', via: [24, -4] },
  );
  layers.push(layer(qroovy({ face: 'tongue', sweat: 4, arms, legs: 'step' }), S, qx, qy));
  // phones being pushed at the booth (frame 2, right)
  const ph = new Pixels();
  phone(ph, 0, 0, STYLE_COLOURS[styles[0] ?? 'bachata'] ?? '#3b82f6');
  phone(ph, 16, 26, STYLE_COLOURS[styles[1] ?? 'salsa'] ?? '#ef4444');
  layers.push(layer(ph, 12, 1820, 260));
  const bub = new Pixels();
  bubble(bub, 0, 0, 40, 9, 'right');
  bubble(bub, 20, 32, 40, 9, 'right');
  layers.push(layer(bub, 10, 1440, 120));
  const notes = new Pixels();
  note(notes, 0, 0);
  note(notes, 22, -10, '#4f9e36');
  layers.push(layer(notes, 10, 600, 470));

  // frame 3: paper ground, calm qroovy with a QR card, the queue in turns
  const F3 = 2 * FW;
  const calm = qroovy({
    face: 'cool',
    arms: [
      { from: 'left', to: [-2, 11], hand: 'fist' },
      { from: 'top-right', to: [33, -17], hand: 'point' },
    ],
    legs: 'kick',
    blush: true,
  });

  const qr = new Pixels();
  qrCard(qr, 0, 0);
  const qs = qrCard(new Pixels(), 0, 0);
  layers.push(layer(qr, 9, F3 + 20, 800 - qs * 9, 2)); // bottom edge at y 800, just above the hand: nothing covers the code
  layers.push(layer(calm, 12, F3 + 290, 700, 2)); // after the card: the hand grips its edge
  const q = new Pixels();
  const turn = rotation(styles, 4);
  turn.forEach((st, i) => card(q, 0, i * 10, st, i === 0));
  layers.push(layer(q, 11, F3 + 720, 440, 2));
  turn.forEach((st, i) => cardLabels(labels, F3 + 720, 440 + i * 110, 11, st));

  return {
    gag: 'octo-dj',
    frames: 3,
    grounds: [NIGHT, NIGHT, PAPER],
    layers,
    labels,
    slots: [
      {
        id: 'open',
        kind: 'display',
        frame: 0,
        x: 80,
        y: 110,
        w: 920,
        maxChars: 40,
        align: 'left',
        brief:
          'Frame 1 opener: an unresolved line about running the music at a social. Works with no context.',
      },
      {
        id: 'ask1',
        kind: 'bubble',
        frame: 1,
        x: 1450,
        y: 128,
        w: 380,
        h: 70,
        maxChars: 18,
        brief: 'A guest request shouted at the booth (short, real-sounding).',
      },
      {
        id: 'ask2',
        kind: 'bubble',
        frame: 1,
        x: 1650,
        y: 448,
        w: 380,
        h: 70,
        maxChars: 18,
        brief: 'A second, different request.',
      },
      {
        id: 'mid',
        kind: 'body',
        frame: 1,
        x: 1160,
        y: 1180,
        w: 860,
        maxChars: 70,
        align: 'left',
        brief: 'Frame 2: the point, from the source post, in our words.',
      },
      {
        id: 'turn',
        kind: 'display',
        frame: 2,
        x: F3 + 80,
        y: 110,
        w: 920,
        maxChars: 44,
        align: 'left',
        brief:
          'Frame 3 resolution: the queue takes the requests, in turns. Makes frame 1 mean more.',
      },
    ],
  };
}

function shoulderTap(styles: string[]): Scene {
  const layers: Layer[] = [];
  const labels: Label[] = [];
  const S = 14;
  const dress = STYLE_COLOURS[styles[0] ?? 'salsa'] ?? '#ef4444';
  // frame 1: dancing together
  const px1 = 640;
  const py1 = 700;
  layers.push(
    layer(
      qroovy({
        face: 'love',
        blush: true,
        legs: 'step',
        arms: [
          {
            from: 'right',
            to: [Math.round(unit(130, S, px1 + 14)), Math.round(unit(640, S, py1 + 9 * S))], // her hand, not her face
            hand: 'fist',
          },
          { from: 'top-left', to: [-6, -10], hand: 'open' },
        ],
      }),
      S,
      130,
      640,
      0,
    ),
  );
  const pa = new Pixels();
  partner(pa, 0, 0, dress, 'dance');
  layers.push(layer(pa, S, px1, py1, 0));
  const n1 = new Pixels();
  note(n1, 0, 0);
  note(n1, 22, 8, '#4f9e36');
  layers.push(layer(n1, 10, 380, 420, 0));

  // frames 2–3: the tapping arm reaches across the seam from frame 3 to qroovy's shoulder in frame 2
  const qx2 = FW + 220; // the raised hand stays inside the frame
  const qy2 = 640;
  layers.push(
    layer(
      qroovy({
        face: 'shock', // no sweat drops: they sat on the raised arm and against the tapping hand
        legs: 'tiptoe',
        arms: [
          { from: 'left', to: [-7, -2], hand: 'open' },
          { from: 'low-right', to: [39, 33], hand: 'open' }, // letting go of the partner
        ],
      }),
      S,
      qx2,
      qy2,
      1,
    ),
  );
  const tap = new Pixels();
  tapHand(tap, 0, 0, 'right', 76);
  // fingertip on the right shoulder; the arm runs across the seam to the asker in frame 3
  layers.push(layer(tap, S, qx2 + 33 * S, qy2 + 16 * S));
  const sp = new Pixels();
  partner(sp, 0, 0, dress, 'dance'); // still in hold: she spins out in frame 3
  layers.push(layer(sp, S, FW + 784, 985, 1)); // below the tapping arm's path
  // frame 3: the asker's phone at the end of the arm; partner falling off the bottom edge
  const ph = new Pixels();
  phone(ph, 0, 0, STYLE_COLOURS[styles[1] ?? 'bachata'] ?? '#3b82f6');
  layers.push(layer(ph, 14, 2 * FW + 796, 748, 2)); // over her raised hand
  // the asker: the tapping arm ends at their shoulder; the phone is in their other hand
  const asker = new Pixels();
  partner(asker, 0, 0, STYLE_COLOURS[styles[1] ?? 'bachata'] ?? '#3b82f6', 'dance');
  layers.push(layer(asker, S, 2 * FW + 640, 798, 2));
  const bub = new Pixels();
  bubble(bub, 0, 0, 52, 10, 'right'); // tail lands just above the asker's head
  layers.push(layer(bub, 10, 2 * FW + 260, 608, 2));
  const fall = new Pixels();
  partner(fall, 0, 0, dress, 'fall');
  layers.push(layer(fall, 16, 2 * FW + 700, FH - 120, 2));

  // frame 4: dancing again; a phone adds a card to the queue
  const F4 = 3 * FW;
  layers.push(
    layer(
      qroovy({
        face: 'happy',
        legs: 'kick',
        arms: [
          { from: 'right', to: [36, 13], hand: 'fist' },
          { from: 'left', to: [-7, 6], hand: 'open' },
        ],
      }),
      S,
      F4 + 230,
      700,
      3,
    ),
  );
  const pa4 = new Pixels();
  partner(pa4, 0, 0, dress, 'spin');
  layers.push(layer(pa4, S, F4 + 730, 760, 3));
  const q = new Pixels();
  const turn = rotation(styles, 3);
  turn.forEach((st, i) => card(q, i * (CARD_W + 3), 0, st));
  layers.push(layer(q, 10, F4 + 80, 470, 3));
  turn.forEach((st, i) => cardLabels(labels, F4 + 80 + i * (CARD_W + 3) * 10, 470, 10, st));

  return {
    gag: 'shoulder-tap',
    frames: 4,
    grounds: [NIGHT, NIGHT, NIGHT, NIGHT],
    layers,
    labels,
    slots: [
      {
        id: 'open',
        kind: 'display',
        frame: 0,
        x: 80,
        y: 110,
        w: 920,
        maxChars: 40,
        align: 'left',
        brief: 'Frame 1: mid-dance, a happy unresolved line.',
      },
      {
        id: 'beat',
        kind: 'display',
        frame: 1,
        x: FW + 80,
        y: 110,
        w: 920,
        maxChars: 50,
        align: 'left',
        brief: 'Frame 2: the tap. One short line.',
      },
      {
        id: 'ask',
        kind: 'bubble',
        frame: 2,
        x: 2 * FW + 275,
        y: 626,
        w: 490,
        h: 75,
        maxChars: 22,
        brief: 'What the person tapping asks for (a song request).',
      },
      {
        id: 'fallout',
        kind: 'display',
        frame: 2,
        x: 2 * FW + 80,
        y: 160,
        w: 920,
        maxChars: 50,
        align: 'left',
        brief: 'Frame 3: the consequence, deadpan.',
      },
      {
        id: 'turn',
        kind: 'display',
        frame: 3,
        x: F4 + 80,
        y: 110,
        w: 920,
        maxChars: 44,
        align: 'left',
        brief: 'Frame 4 resolution: the request goes in the queue, the dance goes on.',
      },
    ],
  };
}

function hog(styles: string[]): Scene {
  const layers: Layer[] = [];
  const labels: Label[] = [];
  const hogStyle = styles[1] ?? 'bachata';
  const CS = 10;
  // frames 1–2: one long line of the same style, crossing the seam
  const row = new Pixels();
  const n = 8;
  for (let i = 0; i < n; i += 1) card(row, i * (CARD_W + 2), (i % 2) * 2, hogStyle);
  layers.push(layer(row, CS, 330, 640));
  for (let i = 0; i < n; i += 1)
    cardLabels(labels, 330 + i * (CARD_W + 2) * CS, 640 + (i % 2) * 2 * CS, CS, hogStyle);
  const ph = new Pixels();
  phone(ph, 0, 0, STYLE_COLOURS[hogStyle] ?? '#3b82f6');
  layers.push(layer(ph, 20, 110, 560));
  // qroovy squashed under the line in frame 2
  layers.push(
    layer(
      qroovy({
        face: 'cry',
        sweat: 1,
        arms: [
          { from: 'top-left', to: [2, -10], hand: 'open' },
          { from: 'top-right', to: [30, -10], hand: 'open' },
        ],
      }),
      12,
      FW + 380,
      850,
      1,
    ),
  );
  // frame 3: the same line, in turns; qroovy on the needle
  const F3 = 2 * FW;
  const fair = new Pixels();
  const turn = rotation([styles[0] ?? 'salsa', hogStyle, ...styles.slice(2), 'wcs'], 4);
  turn.forEach((st, i) => card(fair, 0, i * 10, st, i === 0));
  layers.push(layer(fair, CS, F3 + 600, 520, 2));
  turn.forEach((st, i) => cardLabels(labels, F3 + 600, 520 + i * 100, CS, st));
  layers.push(
    layer(
      qroovy({
        face: 'smug',
        legs: 'stand',
        arms: [{ from: 'right', to: [36, -2], hand: 'point' }],
      }),
      13,
      F3 + 90,
      700,
      2,
    ),
  );
  const v = new Pixels();
  vinyl(v, 9, 9, 9, STYLE_COLOURS[turn[0]!] ?? '#ef4444');
  layers.push(layer(v, 10, F3 + 120, 440, 2));

  return {
    gag: 'hog',
    frames: 3,
    grounds: [NIGHT, NIGHT, NIGHT],
    layers,
    labels,
    slots: [
      {
        id: 'open',
        kind: 'display',
        frame: 0,
        x: 80,
        y: 110,
        w: 920,
        maxChars: 40,
        align: 'left',
        brief: 'Frame 1: someone queues a lot of one style; unresolved.',
      },
      {
        id: 'mid',
        kind: 'body',
        frame: 1,
        x: FW + 80,
        y: 140,
        w: 860,
        maxChars: 70,
        align: 'left',
        brief: 'Frame 2: what that does to everyone else on the floor.',
      },
      {
        id: 'turn',
        kind: 'display',
        frame: 2,
        x: F3 + 80,
        y: 110,
        w: 920,
        maxChars: 44,
        align: 'left',
        brief: 'Frame 3 resolution: styles take turns.',
      },
    ],
  };
}

/** Styles in turn, never two of one style running, padded with the house preferences. */
export function rotation(styles: string[], n: number): string[] {
  const pool = [...new Set([...styles, 'salsa', 'bachata', 'wcs'])];
  return Array.from({ length: n }, (_, i) => pool[i % pool.length]!);
}

export function buildScene(gag: GagId, styles: string[]): Scene {
  switch (gag) {
    case 'octo-dj':
      return octoDj(styles);
    case 'shoulder-tap':
      return shoulderTap(styles);
    case 'hog':
      return hog(styles);
  }
}

export type { Face };
