import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Sheet } from './Sheet';

let now = 0;
beforeEach(() => {
  now = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(400);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function pull(dy: number, ms: number, from = '.qsheet-head') {
  const el = document.querySelector(from)!;
  fireEvent.pointerDown(el, { clientY: 100, pointerId: 1 });
  now += ms;
  fireEvent.pointerMove(el, { clientY: 100 + dy, pointerId: 1 });
  const mid = screen.getByRole('dialog').style.transform;
  fireEvent.pointerUp(el, { clientY: 100 + dy, pointerId: 1 });
  return mid;
}
const open = () => {
  const onClose = vi.fn();
  render(
    <Sheet label="Menu" onClose={onClose}>
      rows
    </Sheet>,
  );
  return onClose;
};

describe('Sheet: dragging it shut', () => {
  it('follows the finger and closes past a quarter of its height', () => {
    const onClose = open();
    expect(pull(120, 900)).toBe('translateY(120px)');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
  it('closes on a short, quick flick', () => {
    const onClose = open();
    pull(50, 60);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
  it('springs back after a short, slow pull, and never moves up', () => {
    const onClose = open();
    pull(40, 900);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog').style.transform).toBe('');
    expect(pull(-80, 900)).toBe('');
  });
  it('a press on the close button is not a drag', () => {
    const onClose = open();
    pull(200, 900, '.qsheet-head button');
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
