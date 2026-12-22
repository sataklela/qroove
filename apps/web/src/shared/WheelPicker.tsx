import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';

const ITEM = 44; // px; also the touch-target size
const ITEM_X = 38; // px: an item of a sideways wheel, inside a row that is itself a full target
const ROWS = 5;
const SETTLE_MS = 40; // was 90: the wheel now follows the scroll live, this only confirms the rest position

/**
 * A vertical drum: scroll-snap rows that fade away above and below the highlighted one. The only
 * way to change the value is to spin it (or use arrow keys), so there is nothing to type.
 * `horizontal` lays the same wheel on its side, three items wide, to fit in a row.
 */
export function WheelPicker<T extends string | number>({
  values,
  value,
  onChange,
  format = String,
  render,
  label,
  className = '',
  horizontal = false,
}: {
  values: readonly T[];
  value: T;
  onChange: (v: T) => void;
  format?: (v: T) => string;
  render?: (v: T) => ReactNode;
  label: string;
  className?: string;
  horizontal?: boolean;
}) {
  const item = horizontal ? ITEM_X : ITEM;
  const pos = horizontal ? 'scrollLeft' : 'scrollTop';
  const pad = horizontal ? { width: ITEM_X } : { height: ITEM * 2 };
  const scroller = useRef<HTMLDivElement>(null);
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const frame = useRef<number | undefined>(undefined);
  /** True while a finger or momentum is moving the wheel: external-value syncing must not fight it. */
  const spinning = useRef(false);
  /** The last value we reported, so a stale closure never reports the same row twice. */
  const reported = useRef<T>(value);
  const index = Math.max(0, values.indexOf(value));
  // Follow the parent when it changes the value itself (defaults, keyboard, clamping).
  useEffect(() => {
    reported.current = value;
  }, [value]);

  // Moving the wheel to another place in the page (a row that was reordered) resets its scrolling to
  // the start, without a change of value. Put it back before that shows or is taken for a choice.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && index > 0 && !spinning.current && el[pos] === 0) el[pos] = index * item;
  });

  // Follow external changes (defaults, keyboard) without fighting a spin in progress.
  useEffect(() => {
    const el = scroller.current;
    if (el && !spinning.current && Math.abs(el[pos] - index * item) > 1) {
      el.scrollTo?.({ [horizontal ? 'left' : 'top']: index * item, behavior: 'smooth' });
      el[pos] = index * item;
    }
  }, [index, horizontal, item, pos]);

  useEffect(
    () => () => {
      clearTimeout(settle.current);
      if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    },
    [],
  );

  // `scrollend` fires the moment the snap finishes, so the wheel settles without waiting on a timer.
  useEffect(() => {
    const el = scroller.current;
    if (!el || !('onscrollend' in window)) return;
    const done = () => {
      clearTimeout(settle.current);
      spinning.current = false;
      commitFromScroll();
    };
    el.addEventListener('scrollend', done);
    return () => el.removeEventListener('scrollend', done);
  });

  function commitFromScroll() {
    const el = scroller.current;
    if (!el) return;
    const i = Math.min(values.length - 1, Math.max(0, Math.round(el[pos] / item)));
    const v = values[i]!;
    if (v !== reported.current) {
      reported.current = v;
      onChange(v);
    }
  }

  const move = (to: number) => {
    const i = Math.min(values.length - 1, Math.max(0, to));
    if (values[i] !== value) {
      reported.current = values[i]!;
      onChange(values[i]!);
    }
  };

  return (
    <div
      className={`wheel ${horizontal ? 'sideways ' : ''}${className}`}
      style={horizontal ? { width: ITEM_X * 3, height: ITEM } : { height: ITEM * ROWS }}
    >
      {/* The scrolling element is itself the focusable control, so keyboard users can reach it. */}
      <div
        ref={scroller}
        className="wheel-scroll"
        role="spinbutton"
        tabIndex={0}
        aria-label={label}
        aria-valuenow={typeof value === 'number' ? value : index}
        aria-valuemin={typeof values[0] === 'number' ? (values[0] as number) : 0}
        aria-valuemax={
          typeof values[0] === 'number' ? (values[values.length - 1] as number) : values.length - 1
        }
        aria-valuetext={format(value)}
        onKeyDown={(e) => {
          const steps: Record<string, number> = horizontal
            ? { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }
            : { ArrowUp: -1, ArrowDown: 1, PageUp: -4, PageDown: 4 };
          const step = steps[e.key];
          // On a TV, up and down walk through the rows instead.
          if (horizontal && /Up|Down/.test(e.key) && 'tv' in document.documentElement.dataset)
            return;
          if (step !== undefined) {
            e.preventDefault();
            move(index + step);
          } else if (e.key === 'Home') {
            e.preventDefault();
            move(0);
          } else if (e.key === 'End') {
            e.preventDefault();
            move(values.length - 1);
          }
        }}
        onScroll={() => {
          spinning.current = true;
          // Follow the wheel live, so the number under the highlight changes as it passes.
          if (frame.current === undefined) {
            frame.current = requestAnimationFrame(() => {
              frame.current = undefined;
              commitFromScroll();
            });
          }
          // Fallback for browsers without `scrollend`: short, since the snap itself is the slow part.
          clearTimeout(settle.current);
          settle.current = setTimeout(() => {
            spinning.current = false;
            commitFromScroll();
          }, SETTLE_MS);
        }}
      >
        <div className="wheel-pad" style={pad} aria-hidden="true" />
        {values.map((v, i) => (
          <div
            key={String(v)}
            className={`wheel-item${i === index ? ' on' : ''}`}
            style={horizontal ? { width: ITEM_X } : { height: ITEM }}
            aria-hidden="true"
            onClick={() => move(i)}
          >
            {render ? render(v) : format(v)}
          </div>
        ))}
        <div className="wheel-pad" style={pad} aria-hidden="true" />
      </div>
      {/* After the scroller, so keyboard focus can mark it (`:focus-visible + .wheel-band`). */}
      <div
        className="wheel-band"
        aria-hidden="true"
        style={horizontal ? { width: ITEM_X } : { height: ITEM }}
      />
    </div>
  );
}
