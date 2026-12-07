import type { RulesSnapshot } from '@qroove/contracts';
import { BRAND, genresOf } from '@qroove/config';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { Link } from 'react-router';
import { ConnectionBadge } from '../attendee/ConnectionBadge';
import { GenreDot, StyleSwatches } from './Genre';
import type { Connection } from './useEventStream';
import { BookOpen, ListMusic, Menu, Moon, Sun, Tv } from 'lucide-react';
import { Sheet } from './Sheet';
import { currentTheme, setTheme } from './storage';
import { setWallForced, useConsoleLayout } from '../admin/layout';

interface HeaderEvent {
  rules: RulesSnapshot | null;
  name: string | null;
  connection: Connection | null;
}
const NO_EVENT: HeaderEvent = { rules: null, name: null, connection: null };
const RulesCtx = createContext<{
  event: HeaderEvent;
  setEvent: (e: HeaderEvent) => void;
}>({ event: NO_EVENT, setEvent: () => {} });

export function MenuProvider({ children }: { children: ReactNode }) {
  const [event, setEvent] = useState<HeaderEvent>(NO_EVENT);
  return <RulesCtx.Provider value={{ event, setEvent }}>{children}</RulesCtx.Provider>;
}

/** "Mango Octopus Rye" -> "mango-octopus-rye". */
export const nameToken = (name: string) => name.trim().toLowerCase().split(/\s+/).join('-');

/** "ABC-123": shown as it is, big enough to read out across a room. */
const isRoomCode = (name: string) => /^[0-9A-Z]{3}-[0-9A-Z]{3}$/.test(name);

/** Pages with an event publish its rules and name here, for the header menu and the header name. */
export function useMenuRules(
  rules: RulesSnapshot | null | undefined,
  name?: string | null | undefined,
  connection?: Connection | undefined,
) {
  const { setEvent } = useContext(RulesCtx);
  useEffect(() => {
    setEvent({ rules: rules ?? null, name: name ?? null, connection: connection ?? null });
    return () => setEvent(NO_EVENT);
  }, [rules, name, connection, setEvent]);
}

/** The event's name in the header: small, lower-case, hyphenated, and plainly not a control. */
export function HeaderEventName() {
  const { event } = useContext(RulesCtx);
  if (!event.name) return <span className="topbar-spacer" />;
  return (
    <div className="event-token">
      <span aria-hidden="true" className={isRoomCode(event.name) ? 'room-code-chip' : undefined}>
        {isRoomCode(event.name) ? event.name : nameToken(event.name)}
      </span>
      {event.connection ? <ConnectionBadge connection={event.connection} /> : null}
    </div>
  );
}

export function RulesList({ rules }: { rules: RulesSnapshot }) {
  const single = rules.segments.length === 1;
  return (
    <ul className="rules-list">
      {rules.segments.map((seg, i) => {
        const genres = genresOf(seg.enabledStyles);
        return (
          <li key={i}>
            {single ? null : <strong>{i + 1}. </strong>}
            <StyleSwatches styles={seg.enabledStyles} size={16} />{' '}
            {genres.map((g) => (
              <span key={g} className="cap">
                <GenreDot genre={g} size={12} />×{seg.runCaps[g]}
              </span>
            ))}
          </li>
        );
      })}
      <li>
        <strong>{rules.submissionLimit}</strong> songs each
      </li>
    </ul>
  );
}

/**
 * Top-right: one control, More (Dancefloor × Astryx: one header control, the rest concealed). It
 * opens a sheet from the bottom edge: the event's rules, the big-screen view on the console, the
 * light/dark switch, then docs and legal. Rows lead with an icon and keep their word: a list of
 * settings is read, not recognised.
 */
export function AppMenu() {
  const {
    event: { rules },
  } = useContext(RulesCtx);
  const [open, setOpen] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [theme, setThemeState] = useState(currentTheme);
  const layout = useConsoleLayout();
  // The organiser console marks the body; only there does the big-screen view apply.
  const onConsole = open && document.body.classList.contains('console');
  const close = useCallback(() => setOpen(false), []);
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <div className="menu">
      <button
        type="button"
        className="btn ghost icon-btn"
        aria-label="Menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="app-menu"
        onClick={() => setOpen(!open)}
      >
        <Menu aria-hidden size={24} strokeWidth={1.75} />
      </button>
      {open ? (
        <Sheet id="app-menu" label="Menu" onClose={close}>
          <div className="menu-panel" role="group" aria-label="Menu">
            {rules ? (
              <div>
                <button
                  type="button"
                  className="btn ghost menu-row"
                  aria-expanded={showRules}
                  onClick={() => setShowRules(!showRules)}
                >
                  <ListMusic aria-hidden size={22} strokeWidth={1.75} /> Session rules
                </button>
                {showRules ? <RulesList rules={rules} /> : null}
              </div>
            ) : null}
            {onConsole ? (
              <button
                type="button"
                className="btn ghost menu-row"
                aria-pressed={layout === 'wall'}
                onClick={() => {
                  setWallForced(layout !== 'wall');
                  close();
                }}
              >
                <Tv aria-hidden size={22} strokeWidth={1.75} /> Big-screen view:{' '}
                {layout === 'wall' ? 'on' : 'off'}
              </button>
            ) : null}
            <button
              type="button"
              className="btn ghost menu-row"
              onClick={() => {
                setTheme(next);
                setThemeState(next);
              }}
            >
              {next === 'light' ? (
                <Sun aria-hidden size={22} strokeWidth={1.75} />
              ) : (
                <Moon aria-hidden size={22} strokeWidth={1.75} />
              )}
              {next === 'light' ? 'Light mode' : 'Dark mode'}
            </button>
            <a href={BRAND.docsPath} className="btn ghost menu-row">
              <BookOpen aria-hidden size={22} strokeWidth={1.75} /> Docs
            </a>
            <hr className="menu-rule" />
            <Link to="/privacy" className="btn ghost menu-row menu-legal" onClick={close}>
              Privacy
            </Link>
            <Link to="/terms" className="btn ghost menu-row menu-legal" onClick={close}>
              Terms
            </Link>
            <a href={BRAND.repoUrl} className="btn ghost menu-row menu-legal" rel="noopener">
              Source
            </a>
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}
