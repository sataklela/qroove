/**
 * Tree F: when a post goes out. Feed posts at 09:00 London, Tuesday to Sunday, at most one a day.
 * Saturday and Sunday are active (owner, 2026-12-12): Qroove is used at weekend dances, so unlike
 * UnTXT its people are around then. Monday stays off. Pure.
 */
const DAYS = new Set([0, 2, 3, 4, 5, 6]);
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

/** The instant of 09:00 London on a London calendar day. */
function at9(y: number, m: number, day: number): Date {
  const guess = new Date(Date.UTC(y, m - 1, day, HOUR));
  const off = london(guess).h - HOUR; // BST: 1
  return new Date(guess.getTime() - off * 3600e3);
}

export function nextSlot(now: Date, taken: readonly string[]): Date {
  for (let k = 0; k < 21; k += 1) {
    const d = new Date(now.getTime() + k * 864e5);
    const l = london(d);
    if (!DAYS.has(l.dow)) continue;
    const s = at9(l.y, l.m, l.day);
    if (s.getTime() <= now.getTime()) continue;
    if (taken.some((t) => new Date(t).toDateString() === s.toDateString())) continue;
    return s;
  }
  throw new Error('no slot in three weeks');
}

export const isLate = (slot: string, now: Date) =>
  now.getTime() - new Date(slot).getTime() > LATE_MS;
