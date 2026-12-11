/**
 * A tiny pixel canvas. Qroovy is pixel art (like the logo), so every drawing is a grid
 * of cells that code fills; nothing is drawn by a model. `toSvg` turns the grid into
 * crisp <rect>s, merging horizontal runs so a scene stays a few thousand elements.
 */

export type Color = string;

export class Pixels {
  readonly cells = new Map<string, Color>();

  set(x: number, y: number, c: Color): void {
    this.cells.set(`${Math.round(x)},${Math.round(y)}`, c);
  }

  get(x: number, y: number): Color | undefined {
    return this.cells.get(`${Math.round(x)},${Math.round(y)}`);
  }

  rect(x: number, y: number, w: number, h: number, c: Color): void {
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) this.set(x + i, y + j, c);
  }

  /** Thick Bresenham line, `t` cells wide. */
  line(x0: number, y0: number, x1: number, y1: number, c: Color, t = 1): void {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= n; k += 1) {
      const x = x0 + ((x1 - x0) * k) / n;
      const y = y0 + ((y1 - y0) * k) / n;
      this.rect(Math.round(x - (t - 1) / 2), Math.round(y - (t - 1) / 2), t, t, c);
    }
  }

  disc(cx: number, cy: number, r: number, c: Color): void {
    for (let y = -r; y <= r; y += 1)
      for (let x = -r; x <= r; x += 1)
        if (x * x + y * y <= r * r + r * 0.6) this.set(cx + x, cy + y, c);
  }

  /** Draw a sprite given as rows of characters; `pal` maps a character to a colour, '.' is empty. */
  sprite(
    x: number,
    y: number,
    rows: readonly string[],
    pal: Record<string, Color>,
    flip = false,
  ): void {
    rows.forEach((row, j) => {
      [...row].forEach((ch, i) => {
        const c = pal[ch];
        if (c) this.set(flip ? x + row.length - 1 - i : x + i, y + j, c);
      });
    });
  }

  /** Add a 1-cell outline in `c` around every filled cell (only into empty cells). */
  outline(c: Color): void {
    const add: [number, number][] = [];
    for (const key of this.cells.keys()) {
      const [x, y] = key.split(',').map(Number) as [number, number];
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const)
        if (!this.cells.has(`${x + dx},${y + dy}`)) add.push([x + dx, y + dy]);
    }
    for (const [x, y] of add) this.set(x, y, c);
  }

  /** Copy another canvas in, offset; later layers win. */
  stamp(other: Pixels, dx = 0, dy = 0, flip = false, width = 0): void {
    for (const [key, c] of other.cells) {
      const [x, y] = key.split(',').map(Number) as [number, number];
      this.set(flip ? dx + width - 1 - x : dx + x, dy + y, c);
    }
  }

  toSvg(scale: number, ox = 0, oy = 0): string {
    const rows = new Map<number, [number, Color][]>();
    for (const [key, c] of this.cells) {
      const [x, y] = key.split(',').map(Number) as [number, number];
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y)!.push([x, c]);
    }
    const out: string[] = [];
    for (const [y, cells] of rows) {
      cells.sort((a, b) => a[0] - b[0]);
      let i = 0;
      while (i < cells.length) {
        const [x0, c] = cells[i]!;
        let j = i;
        while (
          j + 1 < cells.length &&
          cells[j + 1]![0] === cells[j]![0] + 1 &&
          cells[j + 1]![1] === c
        )
          j += 1;
        const w = cells[j]![0] - x0 + 1;
        out.push(
          `<rect x="${ox + x0 * scale}" y="${oy + y * scale}" width="${w * scale}" height="${scale}" fill="${c}"/>`,
        );
        i = j + 1;
      }
    }
    return out.join('');
  }
}
