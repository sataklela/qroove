import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { StyleId } from '@qroove/config';
import type { BreakSlot } from '@qroove/contracts/breaks';
import { LONG_PRESS_MS, TimelineBar } from './TimelineBar';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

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
  const segs: StyleId[][] = Array.from({ length: breaks.length + 1 }, () => ['salsa', 'bachata']);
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
      />
      <output data-testid="breaks">{JSON.stringify(breaks)}</output>
    </>
  );
}
const breaks = () => JSON.parse(screen.getByTestId('breaks').textContent!) as BreakSlot[];
const part = (n: number, of: number) =>
  screen.getByRole('button', { name: new RegExp(`^Part ${n} of ${of}`) });
const hold = (el: HTMLElement, ms = LONG_PRESS_MS + 50) => {
  fireEvent.pointerDown(el, { clientX: 100 });
  act(() => {
    vi.advanceTimersByTime(ms);
  });
  fireEvent.pointerUp(el, { clientX: 100 });
  fireEvent.click(el); // the click a browser fires after a long press
};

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

  it('adds a switchover only on a long press, in the middle of that part, with no length', () => {
    vi.useFakeTimers();
    const picked: number[] = [];
    render(<Harness onSelect={(i) => picked.push(i)} />);
    hold(part(1, 1)); // pressed a third of the way in, but the switchover goes to the middle
    expect(breaks()).toEqual([sw(60)]);
    expect(picked).toEqual([]); // the click after the hold did not select
    expect(screen.getAllByRole('button', { name: /^Part/ })).toHaveLength(2);
  });

  it('a press that is released early, or turns into a drag, adds nothing', () => {
    vi.useFakeTimers();
    render(<Harness />);
    fireEvent.pointerDown(part(1, 1), { clientX: 100 });
    act(() => {
      vi.advanceTimersByTime(LONG_PRESS_MS - 100);
    });
    fireEvent.pointerUp(part(1, 1), { clientX: 100 });
    fireEvent.pointerDown(part(1, 1), { clientX: 100 });
    fireEvent.pointerMove(part(1, 1), { clientX: 140 });
    act(() => {
      vi.advanceTimersByTime(LONG_PRESS_MS + 500);
    });
    expect(breaks()).toEqual([]);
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
    vi.useFakeTimers();
    render(<Harness planned={15} />); // too short for two parts of 10 minutes
    hold(part(1, 1));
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
    fireEvent.keyDown(part(1, 1), { key: 'b' }); // keyboard equivalent of a long press
    expect(breaks()).toEqual([sw(60)]);
  });

  it('only allows four parts (three switchovers)', () => {
    render(<Harness planned={480} />);
    for (let n = 0; n < 4; n++)
      fireEvent.keyDown(screen.getAllByRole('button', { name: /^Part/ }).at(-1)!, { key: 'b' });
    expect(breaks()).toHaveLength(3);
  });

  it('is always the width of its container: positions are shares of the evening', () => {
    render(<Harness planned={480} start={[sw(240)]} />);
    expect(screen.getByRole('slider', { name: 'Switchover 1' }).style.left).toBe('50%');
  });
});
