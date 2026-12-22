import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_ENABLED_STYLES, type StyleId } from '@qroove/config';
import { GenreRows } from './GenreRows';

const seen = vi.fn();
beforeEach(() => {
  seen.mockClear();
  // Rows 60 px high, one under the other.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    const i = this.parentElement ? [...this.parentElement.children].indexOf(this) : 0;
    return { top: i * 60, height: 60, bottom: i * 60 + 60, left: 0, width: 300 } as DOMRect;
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Rows({ start = DEFAULT_ENABLED_STYLES as readonly StyleId[], keepOne = false }) {
  const [s, setS] = useState<StyleId[]>([...start]);
  const [c, setC] = useState<Partial<Record<StyleId, number>>>({});
  return (
    <GenreRows
      styles={s}
      capOf={(id) => c[id] ?? 1}
      onStyles={setS}
      onCap={(id, n) => {
        seen(id, n);
        setC({ ...c, [id]: n });
      }}
      keepOne={keepOne}
    />
  );
}
/** The styles that play, top to bottom, by name. */
const rows = () => [...document.querySelectorAll('ol .genre-name')].map((e) => e.textContent);
const grip = (i: number) => document.querySelectorAll('.grip')[i]!;
const pull = (i: number, dy: number) => {
  fireEvent.pointerDown(grip(i), { clientY: 100, pointerId: 1 });
  fireEvent.pointerMove(grip(i), { clientY: 100 + dy, pointerId: 1 });
  fireEvent.pointerUp(grip(i), { clientY: 100 + dy, pointerId: 1 });
};

describe('GenreRows', () => {
  it('gives salsa and non-Latin salsa a row and a frequency of their own', () => {
    render(<Rows />);
    const on = within(screen.getByRole('list', { name: 'Playing, in this order' }));
    expect(on.getAllByRole('listitem')).toHaveLength(4);
    const wheel = screen.getByRole('spinbutton', {
      name: 'Non-Latin salsa-compatible: songs in a row',
    });
    fireEvent.keyDown(wheel, { key: 'ArrowRight' });
    expect(seen.mock.calls).toEqual([['salsa_nl', 2]]);
  });
  it('drags a row down, up, and back to where it was', () => {
    render(<Rows />);
    pull(0, 130); // two rows down
    expect(rows()).toEqual([
      'Non-Latin salsa-compatible',
      'Bachata',
      'Salsa',
      'Non-Latin bachata-compatible',
    ]);
    pull(3, -500); // far above the first row: to the top, no further
    expect(rows()).toEqual([
      'Non-Latin bachata-compatible',
      'Non-Latin salsa-compatible',
      'Bachata',
      'Salsa',
    ]);
    pull(1, 20); // less than half a row
    expect(rows()).toEqual([
      'Non-Latin bachata-compatible',
      'Non-Latin salsa-compatible',
      'Bachata',
      'Salsa',
    ]);
  });
  it('moves a row with buttons, which stop at the ends', () => {
    render(<Rows />);
    fireEvent.click(screen.getByRole('button', { name: 'Move Bachata up' }));
    expect(rows().slice(0, 3)).toEqual(['Salsa', 'Bachata', 'Non-Latin salsa-compatible']);
    expect(screen.getByRole('button', { name: 'Move Salsa up' })).toBeDisabled();
  });
  it('switches styles on at the end and off in place, and can hold on to the last one', () => {
    render(<Rows start={['salsa']} keepOne />);
    expect(screen.getByRole('checkbox', { name: 'Salsa' })).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Lindy Hop' }));
    expect(rows()).toEqual(['Salsa', 'Lindy Hop']);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Salsa' }));
    expect(rows()).toEqual(['Lindy Hop']);
  });
});
