import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { StyleId } from '@qroove/config';
import type { BreakSlot } from '@qroove/contracts/breaks';
import { HOLD_MS, TimelineBar } from './TimelineBar';

afterEach(cleanup);

// jsdom has no layout: give the bar a 360 px width starting at x = 0.
beforeEach(() => {
  Element.prototype.getBoundingClientRect = function () {
    return {
      left: 0,
      top: 0,
      right: 360,
      bottom: 52,
      width: 360,
      height: 52,
      x: 0,
      y: 0,
      toJSON() {},
    };
  };
});

function Harness({ planned = 120, start = [] as BreakSlot[], onSelect = (_: number) => {} }) {
  const [breaks, setBreaks] = useState(start);
  const [order, setOrder] = useState<Record<number, StyleId[]>>({});
  const segs: StyleId[][] = Array.from(
    { length: breaks.length + 1 },
    (_, i) => order[i] ?? ['salsa', 'bachata'],
  );
  return (
    <>
      <TimelineBar
        plannedMin={planned}
        breaks={breaks}
        segments={segs}
        selected={0}
        onSelect={onSelect}
        onAdd={(s) => setBreaks((b) => [...b, s].sort((x, y) => x.startMin - y.startMin))}
        onChange={(i, s) => setBreaks((b) => b.map((x, j) => (j === i ? s : x)))}
        onRemove={(i) => setBreaks((b) => b.filter((_, j) => j !== i))}
        onReorder={(i, styles) => setOrder({ ...order, [i]: styles })}
      />
      <output data-testid="order">{JSON.stringify(segs)}</output>
      <output data-testid="breaks">{JSON.stringify(breaks)}</output>
    </>
  );
}
const breaks = () => JSON.parse(screen.getByTestId('breaks').textContent!) as BreakSlot[];
const part = (n: number, of: number) =>
  screen.getByRole('button', { name: new RegExp(`^Part ${n} of ${of}`) });
const scissors = () => screen.getByRole('button', { name: /^Split part|cannot be split$/ });

const sw = (startMin: number): BreakSlot => ({ startMin, durationMin: 0 });

describe('TimelineBar (switchovers: no gaps in the music)', () => {
  it('selects a part with a plain tap', () => {
    const picked: number[] = [];
    render(<Harness start={[sw(60)]} onSelect={(i) => picked.push(i)} />);
    fireEvent.pointerDown(part(2, 2), { clientX: 300 });
    fireEvent.pointerUp(part(2, 2), { clientX: 300 });
    fireEvent.click(part(2, 2));
    expect(picked).toEqual([1]);
    expect(breaks()).toHaveLength(1); // a tap never adds a switchover
  });

  it('splits the chosen part where the scissors point, with no length', () => {
    render(<Harness />);
    expect(scissors()).toHaveAccessibleName('Split part 1 at 1:00');
    expect(scissors().style.left).toBe('50%');
    fireEvent.click(scissors());
    expect(breaks()).toEqual([sw(60)]);
    expect(screen.getAllByRole('button', { name: /^Part \d of/ })).toHaveLength(2);
    expect(scissors()).toHaveAccessibleName('Split part 1 at 0:30'); // now over the first half
  });

  describe('holding a colour', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());
    const order = () => JSON.parse(screen.getByTestId('order').textContent!) as StyleId[][];
    const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

    it('then dragging it down reorders that part only, and splits nothing', () => {
      render(<Harness start={[sw(60)]} />);
      const bar = part(2, 2); // 52 px high: salsa on top, bachata below
      fireEvent.pointerDown(bar, { clientX: 300, clientY: 10, pointerId: 1 });
      wait(HOLD_MS + 10);
      expect(bar.querySelectorAll('.held')).toHaveLength(1);
      fireEvent.pointerMove(bar, { clientX: 300, clientY: 45, pointerId: 1 });
      fireEvent.pointerUp(bar, { clientX: 300, clientY: 45, pointerId: 1 });
      expect(order()).toEqual([
        ['salsa', 'bachata'],
        ['bachata', 'salsa'],
      ]);
      expect(breaks()).toEqual([sw(60)]);
    });

    it('a quick swipe scrolls the page and changes nothing', () => {
      render(<Harness />);
      const bar = part(1, 1);
      fireEvent.pointerDown(bar, { clientX: 100, clientY: 10, pointerId: 1 });
      wait(50);
      fireEvent.pointerMove(bar, { clientX: 100, clientY: 40, pointerId: 1 });
      wait(HOLD_MS);
      expect(bar.querySelector('.held')).toBeNull();
      fireEvent.pointerUp(bar, { clientX: 100, clientY: 45, pointerId: 1 });
      expect(order()).toEqual([['salsa', 'bachata']]);
    });
  });

  it('names every style under the bar, each with its own pattern', () => {
    render(
      <TimelineBar
        plannedMin={60}
        breaks={[]}
        segments={[['salsa', 'salsa_nl', 'ceroc', 'lindy', 'wcs']]}
        selected={0}
        onSelect={() => {}}
        onAdd={() => {}}
        onChange={() => {}}
        onRemove={() => {}}
        onReorder={() => {}}
      />,
    );
    const key = screen.getByRole('list', { name: 'Colour key' });
    expect(key.textContent).toContain('Lindy Hop');
    const patterns = [...document.querySelectorAll('.tl-band')].map((b) => b.className);
    expect(patterns).toEqual([
      'tl-band solid',
      'tl-band striped',
      'tl-band solid',
      'tl-band dotted',
      'tl-band crossed',
    ]);
  });

  it('the parts either side meet: 20 min salsa, 20 min salsa and bachata, then the rest', () => {
    render(<Harness start={[sw(20), sw(40)]} />);
    expect(part(1, 3)).toHaveAccessibleName('Part 1 of 3, 20 minutes');
    expect(part(2, 3)).toHaveAccessibleName('Part 2 of 3, 20 minutes');
    expect(part(3, 3)).toHaveAccessibleName('Part 3 of 3, 80 minutes');
    const labels = document.querySelectorAll('.tl-label');
    expect([...labels].map((l) => l.textContent)).toEqual(['20', '20', '80']);
    expect(document.querySelector('.tl-handle')).toBeNull(); // no length to drag
  });

  it('refuses (and does nothing) where a switchover cannot legally go', () => {
    render(<Harness planned={15} />); // too short for two parts of 10 minutes
    expect(scissors()).toBeDisabled();
    expect(screen.getByText(/Too short to split/)).toBeInTheDocument();
    fireEvent.click(scissors());
    expect(breaks()).toEqual([]);
  });

  it('moves a switchover by dragging it, on the 10-minute grid, never onto another', () => {
    render(<Harness start={[sw(30), sw(60)]} />);
    const first = screen.getByRole('slider', { name: 'Switchover 1' });
    fireEvent.pointerDown(first, { clientX: 90, pointerId: 1 }); // grabbed at 30 min
    fireEvent.pointerMove(first, { clientX: 60, buttons: 1 }); // 20 min
    expect(breaks()[0]).toEqual(sw(20));
    fireEvent.pointerMove(first, { clientX: 180, buttons: 1 }); // onto the second: refused
    expect(breaks()[0]).toEqual(sw(20));
  });

  it('can be used without a pointer: keys move and add; the button removes', () => {
    render(<Harness start={[sw(60)]} />);
    const s = screen.getByRole('slider', { name: 'Switchover 1' });
    s.focus();
    fireEvent.keyDown(s, { key: 'ArrowRight' });
    expect(breaks()[0]).toEqual(sw(70));
    fireEvent.click(s);
    fireEvent.click(screen.getByRole('button', { name: 'Remove switchover 1' }));
    expect(breaks()).toEqual([]);
    fireEvent.keyDown(part(1, 1), { key: 'b' }); // keyboard equivalent of the scissors
    expect(breaks()).toEqual([sw(60)]);
  });

  it('only allows four parts (three switchovers)', () => {
    render(<Harness planned={480} />);
    for (let n = 0; n < 4; n++)
      fireEvent.keyDown(screen.getAllByRole('button', { name: /^Part \d of/ }).at(-1)!, {
        key: 'b',
      });
    expect(breaks()).toHaveLength(3);
  });

  it('is always the width of its container: positions are shares of the evening', () => {
    render(<Harness planned={480} start={[sw(240)]} />);
    expect(screen.getByRole('slider', { name: 'Switchover 1' }).style.left).toBe('50%');
  });
});
