import { STYLE_PRESETS, type StyleId } from '@qroove/config';
import { useRef, useState } from 'react';
import { GenreSwatch, StyleLabel, styleBoxVars, styleName } from '../shared/Genre';
import { move } from '../shared/move';
import { WheelPicker } from '../shared/WheelPicker';
import { RUN_CAPS } from './choices';

interface Drag {
  id: StyleId;
  from: number;
  to: number;
  dy: number;
  /** Middle of every row when the drag began, and the height of the one being dragged. */
  mids: number[];
  height: number;
}

/**
 * The styles of one part of the evening (ADR 0034). Those that play come first, in the order starter
 * songs rotate: drag a row by its grip to change it. Each has its own "songs in a row" on a sideways
 * wheel. The styles that do not play follow, one tap away. Two hidden buttons per row move it for
 * keyboard, TV remote and screen-reader users.
 */
export function GenreRows({
  styles,
  capOf,
  onStyles,
  onCap,
  keepOne = false,
}: {
  styles: readonly StyleId[];
  capOf: (id: StyleId) => number;
  onStyles: (next: StyleId[]) => void;
  onCap: (id: StyleId, n: number) => void;
  /** The last style cannot be switched off (a running event always needs one). */
  keepOne?: boolean;
}) {
  const list = useRef<HTMLOListElement>(null);
  const startY = useRef(0);
  const [drag, setDrag] = useState<Drag | null>(null);
  const off = STYLE_PRESETS.filter((p) => !styles.includes(p.id));

  const toggle = (id: StyleId) => {
    const on = styles.includes(id);
    return (
      <button
        type="button"
        role="checkbox"
        aria-checked={on}
        disabled={keepOne && on && styles.length === 1}
        className={`genre-toggle${on ? ' on' : ''}`}
        style={styleBoxVars(id)}
        onClick={() => onStyles(on ? styles.filter((x) => x !== id) : [...styles, id])}
      >
        <GenreSwatch style={id} size={16} label={false} />
        <span className="genre-name">
          <StyleLabel id={id} />
        </span>
      </button>
    );
  };

  function lift(e: React.PointerEvent, id: StyleId, from: number) {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    startY.current = e.clientY;
    const boxes = [...list.current!.children].map((el) => el.getBoundingClientRect());
    setDrag({
      id,
      from,
      to: from,
      dy: 0,
      mids: boxes.map((b) => b.top + b.height / 2),
      height: boxes[from]!.height,
    });
  }
  function drop() {
    if (drag && drag.to !== drag.from) onStyles(move(styles, drag.from, drag.to));
    setDrag(null);
  }
  const shift = (i: number) => {
    if (!drag || i === drag.from) return 0;
    if (i > drag.from && i <= drag.to) return -drag.height;
    if (i < drag.from && i >= drag.to) return drag.height;
    return 0;
  };

  return (
    <div role="group" aria-label="Dance styles" className="genre-rows">
      <ol ref={list} aria-label="Playing, in this order">
        {styles.map((id, i) => {
          const name = styleName(id);
          const cap = capOf(id);
          const lifted = drag?.id === id;
          const y = lifted ? drag.dy : shift(i);
          return (
            <li
              key={id}
              className={`genre-row${lifted ? ' dragging' : ''}`}
              style={{
                transform: y ? `translateY(${y}px)` : undefined,
                transition: drag && !lifted ? 'transform var(--duration-fast)' : 'none',
              }}
            >
              <span
                className="grip"
                aria-hidden="true"
                title="Drag to reorder"
                onPointerDown={(e) => lift(e, id, i)}
                onPointerMove={(e) => {
                  if (!drag || !lifted) return;
                  const dy = e.clientY - startY.current;
                  const at = drag.mids[drag.from]! + dy;
                  const to = drag.mids.filter((m, j) => j !== drag.from && m < at).length;
                  setDrag({ ...drag, dy, to });
                }}
                onPointerUp={drop}
                onPointerCancel={() => setDrag(null)}
              >
                ⠿
              </span>
              {toggle(id)}
              <WheelPicker
                horizontal
                label={`${name}: songs in a row`}
                values={RUN_CAPS.includes(cap) ? RUN_CAPS : [...RUN_CAPS, cap]}
                value={cap}
                onChange={(n) => onCap(id, n)}
              />
              <span className="row-moves">
                <button
                  type="button"
                  aria-label={`Move ${name} up`}
                  disabled={i === 0}
                  onClick={() => onStyles(move(styles, i, i - 1))}
                >
                  ↑
                </button>
                <button
                  type="button"
                  aria-label={`Move ${name} down`}
                  disabled={i === styles.length - 1}
                  onClick={() => onStyles(move(styles, i, i + 1))}
                >
                  ↓
                </button>
              </span>
            </li>
          );
        })}
      </ol>
      {off.length > 0 ? (
        <ul aria-label="Not playing">
          {off.map((p) => (
            <li key={p.id}>{toggle(p.id)}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
