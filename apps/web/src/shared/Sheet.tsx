import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

/**
 * A sheet that rises from the bottom edge (Astryx Sheet anatomy; Dancefloor × Astryx, "concealment"):
 * at most ¾ of the screen, a scrim behind it, its close button always in view. Escape, a tap on the
 * scrim or the close button closes it (no Back key on an iPhone, so never rely on it alone).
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
      >
        <div className="qsheet-head">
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
