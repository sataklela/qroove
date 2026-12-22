/**
 * Tree F: when a post goes out, London time, at most one a day. Tuesday to Friday 09:00.
 * Weekends are active (owner, 2026-12-12) and timed to UK social dancers (owner, 2026-12-15):
 * Saturday 17:30, getting ready for the night's social; Sunday 13:00, recovering from it.
 * Monday stays off. Pure.
 */
const TIMES: Record<number, [number, number]> = {
  2: [9, 0],
  3: [9, 0],
  4: [9, 0],
  5: [9, 0],
  6: [17, 30],
  0: [13, 0],
};
export const HOUR = 9;
export const LATE_MS = 12 * 3600e3;

/** London wall-clock parts of an instant. */
function london(d: Date): { y: number; m: number; day: number; dow: number; h: number } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/London',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      weekday: 'short',
      hour: 'numeric',
      hourCycle: 'h23',
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday!);
  return { y: +p.year!, m: +p.month!, day: +p.day!, dow, h: +p.hour! };
}

/** The instant of hh:mm London on a London calendar day. */
function atLondon(y: number, m: number, day: number, hh: number, mm: number): Date {
  const guess = new Date(Date.UTC(y, m - 1, day, hh, mm));
  const off = london(guess).h - hh; // BST: 1
  return new Date(guess.getTime() - off * 3600e3);
}

export function nextSlot(now: Date, taken: readonly string[]): Date {
  for (let k = 0; k < 21; k += 1) {
    const d = new Date(now.getTime() + k * 864e5);
    const l = london(d);
    const t = TIMES[l.dow];
    if (!t) continue;
    const s = atLondon(l.y, l.m, l.day, t[0], t[1]);
    if (s.getTime() <= now.getTime()) continue;
    if (taken.some((t) => new Date(t).toDateString() === s.toDateString())) continue;
    return s;
  }
  throw new Error('no slot in three weeks');
}

export const isLate = (slot: string, now: Date) =>
  now.getTime() - new Date(slot).getTime() > LATE_MS;
