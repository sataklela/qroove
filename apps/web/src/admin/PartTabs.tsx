import { useRef } from 'react';
import { hm } from './TimelineBar';

export const PART_PANEL = 'part-panel';

/**
 * The parts of the evening as browser-style tabs, joined to the panel below them (ADR 0034), so it
 * is plain which part the genres belong to. Nothing is drawn for an evening in one piece.
 */
export function PartTabs({
  spans,
  selected,
  onSelect,
}: {
  spans: ReadonlyArray<readonly [number, number]>;
  selected: number;
  onSelect: (i: number) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  if (spans.length < 2) return null;
  const go = (i: number) => {
    const to = (i + spans.length) % spans.length;
    onSelect(to);
    list.current?.querySelectorAll<HTMLElement>('[role="tab"]')[to]?.focus();
  };
  return (
    <div ref={list} className="part-tabs" role="tablist" aria-label="Parts of the evening">
      {spans.map(([from, to], i) => (
        <button
          key={i}
          type="button"
          role="tab"
          id={`part-tab-${i}`}
          aria-selected={i === selected}
          aria-controls={PART_PANEL}
          tabIndex={i === selected ? 0 : -1}
          onClick={() => onSelect(i)}
          onKeyDown={(e) => {
            const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
            if (step === undefined) return;
            e.preventDefault();
            go(i + step);
          }}
        >
          {hm(from)}–{hm(to)}
        </button>
      ))}
    </div>
  );
}
