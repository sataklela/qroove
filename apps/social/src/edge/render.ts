/**
 * Render a scene to frames with headless Chromium, and lint the words: every slot must fit its
 * line limit and stay inside its frame. Refusals say what to change, because compose hands them
 * straight back to the writer.
 */
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Browser } from 'playwright-core';
import { FH, FW, type Scene } from '../mascot/scenes.js';
import { buildHtml, type Credit } from './template.js';

function chromePath(): string | undefined {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  const root = join(homedir(), '.cache', 'ms-playwright');
  if (!existsSync(root)) return undefined;
  const dirs = readdirSync(root)
    .filter((d) => d.startsWith('chromium-'))
    .sort()
    .reverse();
  for (const d of dirs)
    for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
      const p = join(root, d, sub);
      if (existsSync(p)) return p;
    }
  return undefined;
}

let browser: Browser | undefined;
async function getBrowser(): Promise<Browser> {
  browser ??= await chromium.launch({
    ...(chromePath() ? { executablePath: chromePath()! } : {}),
    args: ['--no-sandbox'],
  });
  return browser;
}
export async function closeBrowser(): Promise<void> {
  await browser?.close();
  browser = undefined;
}

export interface Rendered {
  frames: { jpeg: Buffer; png: Buffer }[];
  problems: string[];
}

export async function renderScene(
  scene: Scene,
  text: Record<string, string>,
  credit: Credit,
): Promise<Rendered> {
  const b = await getBrowser();
  const page = await b.newPage({ viewport: { width: scene.frames * FW, height: FH } });
  try {
    await page.setContent(buildHtml(scene, text, credit), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const problems = await page.evaluate(
      ({ FW }) => {
        const out: string[] = [];
        for (const el of Array.from(document.querySelectorAll<HTMLElement>('.slot'))) {
          const id = el.dataset.slot!;
          const max = Number(el.dataset.max);
          const lh = parseFloat(getComputedStyle(el).lineHeight);
          const range = document.createRange();
          range.selectNodeContents(el);
          const lines = new Set(Array.from(range.getClientRects()).map((r) => Math.round(r.top)))
            .size;
          if (!el.textContent?.trim()) out.push(`${id}: empty; write words for it`);
          else if (lines > max) out.push(`${id}: ${lines} lines, limit ${max}; shorten it`);
          const r = el.getBoundingClientRect();
          const frame = Math.floor(r.left / FW);
          if (r.right > (frame + 1) * FW - 40)
            out.push(`${id}: runs past its frame's right margin; shorten it`);
          if (r.top + Math.min(r.height, lh * max) > 1350 - 30)
            out.push(`${id}: runs off the bottom; shorten it`);
        }
        return out;
      },
      { FW },
    );
    const frames: Rendered['frames'] = [];
    for (let i = 0; i < scene.frames; i += 1) {
      const clip = { x: i * FW, y: 0, width: FW, height: FH };
      frames.push({
        png: await page.screenshot({ clip, type: 'png' }),
        jpeg: await page.screenshot({ clip, type: 'jpeg', quality: 92 }),
      });
    }
    return { frames, problems };
  } finally {
    await page.close();
  }
}
