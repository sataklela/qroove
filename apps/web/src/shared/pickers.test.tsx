import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_ENABLED_STYLES, type StyleId } from '@qroove/config';
import { GenreGroups, GenreSwatch } from './Genre';
import { WheelPicker } from './WheelPicker';

afterEach(cleanup);

function Wheel({
  start = 120,
  onChange = () => {},
}: {
  start?: number;
  onChange?: (v: number) => void;
}) {
  const [v, set] = useState(start);
  const values = Array.from({ length: 32 }, (_, i) => 15 + i * 15);
  return (
    <WheelPicker
      label="Planned time"
      values={values}
      value={v}
      format={(m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`}
      onChange={(n) => {
        set(n);
        onChange(n);
      }}
    />
  );
}

describe('WheelPicker', () => {
  it('shows the current value, and steps with the arrow keys, one row at a time', async () => {
    const seen: number[] = [];
    render(<Wheel onChange={(n) => seen.push(n)} />);
    const wheel = screen.getByRole('spinbutton', { name: 'Planned time' });
    expect(wheel).toHaveAttribute('aria-valuetext', '2:00');
    wheel.focus();
    const user = userEvent.setup();
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}');
    expect(seen).toEqual([135, 150, 135]);
    expect(wheel).toHaveAttribute('aria-valuetext', '2:15');
    await user.keyboard('{End}');
    expect(wheel).toHaveAttribute('aria-valuetext', '8:00');
    await user.keyboard('{ArrowDown}'); // never past the ends
    expect(wheel).toHaveAttribute('aria-valuetext', '8:00');
    await user.keyboard('{Home}');
    expect(wheel).toHaveAttribute('aria-valuetext', '0:15');
  });

  describe('spinning', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());
    it('follows the wheel live, and confirms the rest position within 40 ms of the last scroll', () => {
      const seen: number[] = [];
      const { container } = render(<Wheel onChange={(n) => seen.push(n)} />);
      const scroller = container.querySelector('.wheel-scroll') as HTMLElement;
      scroller.scrollTop = 44 * 3; // index 3 of 15-minute steps starting at 0:15 = 1:00
      fireEvent.scroll(scroller);
      act(() => {
        vi.advanceTimersByTime(20); // one animation frame: the number already follows the wheel
      });
      expect(seen).toEqual([60]);
      scroller.scrollTop = 44 * 4;
      fireEvent.scroll(scroller);
      act(() => {
        vi.advanceTimersByTime(60); // well inside the old 90 ms delay
      });
      expect(seen).toEqual([60, 75]);
    });
    it('does not fight an ongoing spin by scrolling back to the old value', () => {
      const { container } = render(<Wheel />);
      const scroller = container.querySelector('.wheel-scroll') as HTMLElement;
      scroller.scrollTop = 44 * 6;
      fireEvent.scroll(scroller);
      act(() => {
        vi.advanceTimersByTime(20);
      });
      expect(scroller.scrollTop).toBe(44 * 6); // left where the user put it
    });
  });
});

describe('GenreSwatch', () => {
  it('names the style for screen readers, with a white outline hook and stripes for non-Latin', () => {
    render(
      <>
        <GenreSwatch style="salsa" />
        <GenreSwatch style="bachata_nl" />
      </>,
    );
    const salsa = screen.getByRole('img', { name: 'Salsa' });
    expect(salsa.className).toBe('swatch solid');
    expect(salsa.style.getPropertyValue('--c')).toBe('#ef4444');
    const nl = screen.getByRole('img', { name: 'Non-Latin bachata-compatible' });
    expect(nl.className).toContain('striped');
    expect(nl.style.getPropertyValue('--c')).toBe('#3b82f6'); // bachata is blue
  });
});

describe('GenreGroups', () => {
  function Grid() {
    const [v, set] = useState<Set<StyleId>>(new Set(DEFAULT_ENABLED_STYLES));
    return <GenreGroups value={v} onChange={set} />;
  }
  it('starts with salsa and bachata and their non-Latin styles; cha-cha is the extra', () => {
    render(<Grid />);
    const on = screen
      .getAllByRole('checkbox')
      .filter((c) => c.getAttribute('aria-checked') === 'true')
      .map((c) => c.textContent);
    expect(on).toEqual([
      'Salsa',
      'Non-Latin salsa-compatible',
      'Bachata',
      'Non-Latin bachata-compatible',
    ]);
    expect(screen.getByRole('checkbox', { name: 'Cha-cha' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });
  it('groups each genre with its non-Latin counterpart directly under it, then Other alone, then the three Swing dances', () => {
    render(<Grid />);
    const order = screen.getAllByRole('checkbox').map((c) => c.textContent);
    expect(order).toEqual([
      'Salsa',
      'Non-Latin salsa-compatible',
      'Bachata',
      'Non-Latin bachata-compatible',
      'Cha-cha',
      'Non-Latin cha-cha-compatible',
      'Other (Musicality Exercise)',
      'Ceroc',
      'Lindy Hop',
      // The full name and its short form; CSS shows only one of them.
      'West Coast SwingWCS',
    ]);
  });
  it('draws Swing in its own colour and names West Coast Swing in full for screen readers', () => {
    render(<Grid />);
    const wcs = screen.getByRole('checkbox', { name: 'West Coast Swing' });
    expect(wcs.style.getPropertyValue('--c')).toBe('#10b981');
    expect(wcs.querySelector('.label-short')).toHaveTextContent('WCS');
    expect(screen.getByRole('checkbox', { name: 'Lindy Hop' }).className).toContain('genre');
  });
  it('shows each name on a toggle drawn in the canonical genre colour', () => {
    render(<Grid />);
    const salsa = screen.getByRole('checkbox', { name: 'Salsa' });
    expect(salsa).toHaveTextContent('Salsa');
    expect(salsa.className).toContain('genre-toggle genre');
    expect(salsa.style.getPropertyValue('--c')).toBe('#ef4444');
    const nl = screen.getByRole('checkbox', { name: 'Non-Latin bachata-compatible' });
    expect(nl.className).toContain('variant');
    expect(nl.style.getPropertyValue('--c')).toBe('#3b82f6');
    expect(
      screen
        .getByRole('checkbox', { name: 'Other (Musicality Exercise)' })
        .style.getPropertyValue('--c'),
    ).toBe('#a855f7');
    expect(screen.getByRole('checkbox', { name: 'Cha-cha' }).style.getPropertyValue('--c')).toBe(
      '#d97706',
    );
    // Enabled and disabled differ by the `on` state (and aria-checked, so it is not colour alone).
    expect(salsa.className).toContain(' on');
    expect(screen.getByRole('checkbox', { name: 'Cha-cha' }).className).not.toContain(' on');
  });
  it('keeps each non-Latin switch independent of its parent genre', async () => {
    render(<Grid />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: 'Salsa' }));
    expect(screen.getByRole('checkbox', { name: 'Salsa' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    // Switching the parent off does not rewrite the variant, and the other genres are untouched.
    expect(screen.getByRole('checkbox', { name: 'Non-Latin salsa-compatible' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await user.click(screen.getByRole('checkbox', { name: 'Non-Latin bachata-compatible' }));
    expect(screen.getByRole('checkbox', { name: 'Bachata' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByRole('checkbox', { name: 'Non-Latin bachata-compatible' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });
  it('toggles a style on tap', async () => {
    render(<Grid />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: 'Cha-cha' }));
    expect(screen.getByRole('checkbox', { name: 'Cha-cha' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await user.click(screen.getByRole('checkbox', { name: 'Other (Musicality Exercise)' }));
    expect(screen.getByRole('checkbox', { name: 'Other (Musicality Exercise)' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });
});
