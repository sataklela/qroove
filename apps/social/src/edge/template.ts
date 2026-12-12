/**
 * The world canvas as one HTML page: N frames side by side, each 1080×1350. World layers are
 * drawn once across the whole canvas, so anything crossing a seam is pixel-continuous; state
 * layers are clipped to their own frame. Fonts are embedded (nothing is fetched).
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { FH, FW, PAPER, type Scene, type Slot } from '../mascot/scenes.js';

const require = createRequire(import.meta.url);
const font = (pkg: string, file: string) =>
  readFileSync(require.resolve(`${pkg}/files/${file}`)).toString('base64');

let fontCss: string | undefined;
function fonts(): string {
  fontCss ??= [
    [
      'Bricolage',
      '@fontsource-variable/bricolage-grotesque',
      'bricolage-grotesque-latin-wght-normal.woff2',
    ],
    [
      'Atkinson',
      '@fontsource-variable/atkinson-hyperlegible-next',
      'atkinson-hyperlegible-next-latin-wght-normal.woff2',
    ],
    [
      'AtkinsonMono',
      '@fontsource-variable/atkinson-hyperlegible-mono',
      'atkinson-hyperlegible-mono-latin-wght-normal.woff2',
    ],
  ]
    .map(
      ([fam, pkg, file]) =>
        `@font-face{font-family:${fam};src:url(data:font/woff2;base64,${font(pkg!, file!)}) format('woff2');font-weight:100 900;}`,
    )
    .join('');
  return fontCss;
}

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export const TYPE = {
  display: { family: 'Bricolage', size: 92, weight: 800, line: 1.02, maxLines: 3 },
  body: { family: 'Atkinson', size: 44, weight: 600, line: 1.25, maxLines: 3 },
  bubble: { family: 'Bricolage', size: 40, weight: 800, line: 1.1, maxLines: 1 },
  credit: { family: 'Atkinson', size: 30, weight: 600, line: 1.3, maxLines: 2 },
} as const;

export interface Credit {
  /** Instagram handle without @. */
  handle: string;
}

function ink(ground: string): string {
  return ground === PAPER ? '#17141f' : '#f7f2e8';
}

function slotHtml(s: Slot, text: string, ground: string): string {
  const t = TYPE[s.kind];
  const colour = s.kind === 'bubble' ? '#17141f' : ink(ground);
  const box =
    s.kind === 'bubble'
      ? `height:${s.h}px;display:flex;align-items:center;justify-content:center;text-align:center;`
      : `text-align:${s.align ?? 'left'};`;
  return `<div class="slot" data-slot="${s.id}" data-kind="${s.kind}" data-max="${t.maxLines}" style="left:${s.x}px;top:${s.y}px;width:${s.w}px;${box}font-family:${t.family};font-size:${t.size}px;font-weight:${t.weight};line-height:${t.line};color:${colour}">${esc(text)}</div>`;
}

/** Credit on the last frame, bottom-left, placed by code (never the model). */
function creditHtml(scene: Scene, credit: Credit): string {
  if (!credit.handle) return '';
  const last = scene.frames - 1;
  const ground = scene.grounds[last]!;
  const t = TYPE.credit;
  return `<div class="slot" data-slot="credit" data-kind="credit" data-max="${t.maxLines}" style="left:${last * FW + 80}px;top:${FH - 120}px;width:900px;font-family:${t.family};font-size:${t.size}px;font-weight:${t.weight};line-height:${t.line};color:${ink(ground)};opacity:.85">After a post by @${esc(credit.handle)}</div>`;
}

export function buildHtml(scene: Scene, text: Record<string, string>, credit: Credit): string {
  const W = scene.frames * FW;
  const grounds = scene.grounds
    .map(
      (g, i) =>
        `<div style="position:absolute;left:${i * FW}px;top:0;width:${FW}px;height:${FH}px;background:${g}"></div>`,
    )
    .join('');
  const layers = scene.layers
    .map((l) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${FH}" shape-rendering="crispEdges" style="position:absolute;left:0;top:0">${l.pix.toSvg(l.scale, l.x, l.y)}</svg>`;
      if (l.frame === undefined) return svg;
      return `<div style="position:absolute;left:${l.frame * FW}px;top:0;width:${FW}px;height:${FH}px;overflow:hidden"><div style="position:absolute;left:${-l.frame * FW}px;top:0">${svg}</div></div>`;
    })
    .join('');
  const labels = scene.labels
    .map(
      (b) =>
        `<div style="position:absolute;left:${b.x}px;top:${b.y}px;font-family:AtkinsonMono;font-weight:700;font-size:${b.size}px;color:${b.colour};letter-spacing:.02em">${esc(b.text)}</div>`,
    )
    .join('');
  const slots = scene.slots
    .map((s) => slotHtml(s, text[s.id] ?? '', scene.grounds[s.frame]!))
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>${fonts()}
html,body{margin:0;padding:0;background:#000}
#world{position:relative;width:${W}px;height:${FH}px;overflow:hidden}
.slot{position:absolute;white-space:normal;overflow-wrap:break-word;text-wrap:balance}
</style></head><body><div id="world">${grounds}${layers}${labels}${slots}${creditHtml(scene, credit)}</div></body></html>`;
}
