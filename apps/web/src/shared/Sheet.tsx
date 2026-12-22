import { useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';

const CLOSE_SHARE = 0.25; // of the sheet's height
const FLICK = 0.5; // px per ms

/**
 * A sheet that rises from the bottom edge (Astryx Sheet anatomy; Dancefloor × Astryx, "concealment"):
 * at most ¾ of the screen, a scrim behind it, its close button always in view. Escape, a tap on the
 * scrim, the close button or dragging its head down closes it (no Back key on an iPhone, so never
 * rely on it alone).
 */
export function Sheet({
  label,
  onClose,
  children,
  id,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
  id?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', close);
    // Focus moves into the sheet, so a screen reader and a TV remote land on it.
    panel.current?.focus();
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);
  useBackCloses(onClose);
  const pull = useRef<{ y: number; at: number; dy: number } | null>(null);
  const [dy, setDy] = useState<number | null>(null);
  const release = () => {
    const p = pull.current;
    pull.current = null;
    setDy(null);
    if (!p) return;
    const height = panel.current?.offsetHeight || 400;
    const speed = p.dy / Math.max(1, performance.now() - p.at);
    if (p.dy > height * CLOSE_SHARE || (p.dy > 24 && speed > FLICK)) onClose();
  };
  return (
    <div className="qsheet-root">
      <div className="qsheet-scrim" aria-hidden onClick={onClose} />
      <div
        ref={panel}
        id={id}
        className="qsheet"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        style={{
          transform: dy ? `translateY(${dy}px)` : undefined,
          transition: dy === null ? 'transform var(--duration-fast) var(--ease-standard)' : 'none',
        }}
      >
        <div
          className="qsheet-head"
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            pull.current = { y: e.clientY, at: performance.now(), dy: 0 };
          }}
          onPointerMove={(e) => {
            if (!pull.current) return;
            pull.current.dy = Math.max(0, e.clientY - pull.current.y);
            setDy(pull.current.dy);
          }}
          onPointerUp={release}
          onPointerCancel={() => {
            pull.current = null;
            setDy(null);
          }}
        >
          <span className="qsheet-grip" aria-hidden />
          <button type="button" className="btn ghost icon-btn" aria-label="Close" onClick={onClose}>
            <X aria-hidden size={22} strokeWidth={1.75} />
          </button>
        </div>
        <div className="qsheet-body">{children}</div>
      </div>
    </div>
  );
}

/**
 * Android's Back key (and the browser's back) closes an open sheet instead of leaving the page:
 * the sheet holds one history entry; closing it any other way takes that entry back off.
 */
export function useBackCloses(onClose: () => void) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  const pushed = useRef(false);
  const popped = useRef(false);
  const live = useRef(false);
  useEffect(() => {
    live.current = true;
    if (!pushed.current) {
      pushed.current = true;
      history.pushState({ ...(history.state as object), qsheet: true }, '');
    }
    const onPop = () => {
      popped.current = true;
      closeRef.current();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      live.current = false;
      // Deferred: React's dev double-run remounts at once, and must not lose the entry.
      setTimeout(() => {
        if (live.current || popped.current) return;
        if ((history.state as { qsheet?: boolean } | null)?.qsheet) history.back();
      }, 0);
    };
  }, []);
}
