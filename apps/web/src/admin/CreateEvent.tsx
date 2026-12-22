import {
  DEFAULT_ENABLED_STYLES,
  EVENT_LIMITS,
  RULE_DEFAULTS,
  maxSubmissionLimit,
  STYLE_PRESETS,
  genreOf as genreOfStyle,
  type StyleId,
} from '@qroove/config';
import {
  songCoverageProblem,
  segmentSpans,
  validateBreaks,
  type BreakSlot,
} from '@qroove/contracts/breaks';
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ApiError } from '../shared/api';
import { PlaylistInput } from '../shared/PlaylistInput';
import { SongList, type ListSong } from '../shared/SongList';
import { WheelPicker } from '../shared/WheelPicker';
import type { PlaylistSong } from '../shared/api';
import { adminApi, organiserPath } from './adminApi';
import { GenreRows } from './GenreRows';
import { PART_PANEL, PartTabs } from './PartTabs';
import { DURATIONS, RUN_CAPS, limitChoices } from './choices';
import { syncedLimit, trackEstimate } from './progression';
import { hm, TimelineBar } from './TimelineBar';
import { ErrorLine } from './useAction';
import { forgetShared, sharedForNewEvent } from '../share/shared';

interface Seg {
  /** In the organiser's order. */
  styles: StyleId[];
  master: number;
  /** Songs in a row for the styles that differ from `master`. */
  ratio: Partial<Record<StyleId, number>>;
}

const newSeg = (): Seg => ({
  styles: [...DEFAULT_ENABLED_STYLES],
  master: RULE_DEFAULTS.masterRunCap,
  ratio: {},
});
const copySeg = (s: Seg): Seg => ({
  styles: [...s.styles],
  master: s.master,
  ratio: { ...s.ratio },
});
/** The same two-column layout as the style grid: Latin left, non-Latin directly across. */
const PLAYLIST_ROWS: StyleId[][] = [
  ['salsa', 'salsa_nl'],
  ['bachata', 'bachata_nl'],
  ['chacha', 'chacha_nl'],
  ['other'],
  ['ceroc', 'lindy'],
  ['wcs'],
];
const DEFAULT_SONG_MS = 4 * 60_000; // a song of unknown length counts as four minutes, like the scheduler

type StyledSong = ListSong & { style: StyleId };

/** Takes one from each list in turn. */
function interleave<T>(a: readonly T[], b: readonly T[]): T[] {
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [
    ...a.slice(i, i + 1),
    ...b.slice(i, i + 1),
  ]).flat();
}

/** One song of each style in turn, in the order of the styles, so no playlist waits for another. */
function inTurn(songs: readonly StyledSong[], order: readonly StyleId[]): StyledSong[] {
  const lists = order.map((id) => songs.filter((x) => x.style === id));
  const out: StyledSong[] = [];
  for (let i = 0; i < Math.max(0, ...lists.map((l) => l.length)); i++) {
    out.push(...lists.flatMap((l) => l[i] ?? []));
  }
  return out;
}

/** Drops breaks (and merges their parts) until what is left fits the planned time. */
function fitBreaks(planned: number, breaks: BreakSlot[], segs: Seg[]) {
  let b = breaks;
  let s = segs;
  while (b.length > 0 && validateBreaks(planned, b) !== null) {
    b = b.slice(0, -1);
    s = s.slice(0, -1);
  }
  return { breaks: b, segs: s };
}

export default function CreateEvent() {
  const loc = useLocation();
  const [planned, setPlanned] = useState<number>(EVENT_LIMITS.defaultDurationMin);
  const [breaks, setBreaks] = useState<BreakSlot[]>([]);
  // A playlist shared into Qroove for a new event: its style alone, with the link already pasted.
  const [shared] = useState(sharedForNewEvent);
  useEffect(() => {
    if (shared) forgetShared();
  }, [shared]);
  const [segs, setSegs] = useState<Seg[]>(() =>
    shared ? [{ ...newSeg(), styles: [shared.style] }] : [newSeg()],
  );
  const [sel, setSel] = useState(0);
  const [wantedLimit, setLimit] = useState<number>(RULE_DEFAULTS.submissionLimit);
  // While synced, choosing a new planned time also sets the songs per person. Switching sync on
  // again changes nothing by itself: the next planned time does.
  const [synced, setSynced] = useState(true);
  // The ceiling follows the planned time, so shortening the event can lower the choice.
  const maxLimit = maxSubmissionLimit(planned);
  const limit = Math.min(wantedLimit, maxLimit);
  const limits = limitChoices(maxLimit);
  // Playlists: one link per style; their songs go into one list the organiser can sort.
  const [lists, setLists] = useState<Partial<Record<StyleId, string>>>(() =>
    shared ? { [shared.style]: shared.link } : {},
  );
  const [songs, setSongs] = useState<StyledSong[]>([]);
  // Until the organiser sorts the songs by hand they follow the order of the styles.
  const [sorted, setSorted] = useState(false);
  const onTracks = useCallback((key: string, tracks: PlaylistSong[]) => {
    const style = key as StyleId;
    setSongs((prev) => {
      const rest = prev.filter((x) => x.style !== style);
      if (tracks.length === 0) return rest.length === prev.length ? prev : rest;
      // Mixed in, so that a list sorted by hand does not push a new playlist past the time limit.
      return interleave(
        rest,
        tracks.map((t, i) => ({ ...t, style, id: `${style}:${i}:${t.title}` })),
      );
    });
  }, []);
  const [linkStatus, setLinkStatus] = useState<Partial<Record<StyleId, string>>>({});
  const onStatus = useCallback((key: string, status: string) => {
    setLinkStatus((prev) => (prev[key as StyleId] === status ? prev : { ...prev, [key]: status }));
  }, []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const go = useNavigate();

  const cur = segs[Math.min(sel, segs.length - 1)]!;
  const curIndex = Math.min(sel, segs.length - 1);
  const patch = (p: Partial<Seg>) =>
    setSegs((all) => all.map((s, i) => (i === curIndex ? { ...s, ...p } : s)));

  const empty = segs.some((x) => x.styles.length === 0);
  /** Every style of the evening, in the order the parts name them. */
  const order = [...new Set(segs.flatMap((x) => x.styles))];
  const everyStyle = STYLE_PRESETS.filter((p) => order.includes(p.id)).map((p) => p.id);
  // Songs of styles that are no longer in the event are hidden (and dropped when the form is sent).
  const visible = sorted ? songs.filter((x) => order.includes(x.style)) : inTurn(songs, order);
  // Only what fits in the planned time minus one minute can be queued; the rest is greyed out.
  const budgetMs = (planned - 1) * 60_000;
  let used = 0;
  let activeCount = 0;
  for (const x of visible) {
    used += x.durationMs ?? DEFAULT_SONG_MS;
    if (used > budgetMs) break;
    activeCount += 1;
  }
  const active = visible.slice(0, activeCount);
  const coverageProblem = songCoverageProblem(
    everyStyle,
    active.map((x) => x.style),
  );
  const covered = new Set(active.map((x) => genreOfStyle(x.style)));
  // A link the organiser pasted must have loaded before the event is made: otherwise the event
  // would silently start with house songs instead of theirs.
  const linkedStyles = everyStyle.filter((id) => (lists[id] ?? '').trim());
  const linkLoading = linkedStyles.some(
    (id) => linkStatus[id] !== 'ready' && linkStatus[id] !== 'error',
  );
  const linkFailed = linkedStyles.some((id) => linkStatus[id] === 'error');
  const playlistsUsed = visible.length > 0;
  const ready = !empty && !coverageProblem && !linkLoading && !linkFailed && !busy;
  const problem = empty
    ? 'Pick at least one style in every part of the evening.'
    : (coverageProblem ??
      (linkFailed
        ? 'A playlist link could not be read. Fix or clear it before creating the event.'
        : linkLoading
          ? 'Loading playlist songs…'
          : null));
  const estimate = trackEstimate(planned);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    try {
      const first = segs[0]!;
      // Straight to the organiser page: the entry route signs this browser in and clears the secret.
      const made = await adminApi.create({
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        enabledStyles: first.styles,
        masterRunCap: first.master,
        segments: segs.map((s) => ({
          enabledStyles: s.styles,
          masterRunCap: s.master,
          ...(Object.keys(s.ratio).length
            ? {
                ratio: Object.fromEntries(s.styles.map((id) => [id, s.ratio[id] ?? s.master])),
              }
            : {}),
        })),
        submissionLimit: limit,
        plannedDurationMin: planned,
        ...(breaks.length
          ? {
              breaks: breaks.map((b) => ({
                startMin: b.startMin,
                durationSec: 0, // a switchover: the music carries on
              })),
            }
          : {}),
        // Playlist songs replace the house starter songs; never mix them in behind the organiser's back.
        ...(linkedStyles.length ? { starter: false } : {}),
        ...(active.length
          ? {
              songs: active.map(({ title, artist, durationMs, sourceUrl, style }) => ({
                title,
                artist,
                durationMs,
                sourceUrl,
                style,
              })),
            }
          : {}),
      });
      go(organiserPath(made), { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err : null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="planner" onSubmit={(e) => void submit(e)} noValidate>
      <header className="planner-head">
        <div>
          {/* The header carries the mark; the page names only what it is for. */}
          <h1>Plan the evening</h1>
        </div>
        <label className="sync-pill">
          <input
            type="checkbox"
            role="switch"
            checked={synced}
            onChange={(e) => setSynced(e.target.checked)}
          />
          <span className={`sync-dot${synced ? ' on' : ''}`} aria-hidden="true" />
          <span>{synced ? 'Synced parameters' : 'Independent control'}</span>
        </label>
      </header>

      <section className="card stack" aria-labelledby="pl-params">
        <h2 id="pl-params">Event and rotation</h2>
        <div className="params">
          <div className="drum-cell">
            <span className="param-label" aria-hidden="true">
              Total duration
            </span>
            <WheelPicker
              label="Total duration"
              values={DURATIONS}
              value={planned}
              format={hm}
              className="small"
              onChange={(m) => {
                setPlanned(m);
                if (synced) setLimit(syncedLimit(m, maxSubmissionLimit(m)));
                const fit = fitBreaks(m, breaks, segs);
                setBreaks(fit.breaks);
                setSegs(fit.segs);
              }}
            />
          </div>
          <div className="drum-cell">
            <span className="param-label" aria-hidden="true">
              Songs in a row
            </span>
            <WheelPicker
              label="Songs in a row"
              values={RUN_CAPS}
              value={cur.master}
              onChange={(master) => patch({ master, ratio: {} })}
              render={(n) => `${n}`}
              className="small"
            />
          </div>
          <div className="drum-cell">
            <span className="param-label" aria-hidden="true">
              Songs per person
            </span>
            <WheelPicker
              label="Songs per person"
              values={limits}
              value={limit}
              onChange={setLimit}
              className="small"
            />
          </div>
        </div>
      </section>

      <section className="card stack" aria-labelledby="pl-flow">
        <div className="card-head">
          <h2 id="pl-flow">Timeline</h2>
          <span className="muted small" data-testid="summary">
            {hm(planned)}, about {estimate.min}–{estimate.max} songs
          </span>
        </div>
        <TimelineBar
          plannedMin={planned}
          breaks={breaks}
          segments={segs.map((x) => x.styles)}
          selected={curIndex}
          onSelect={setSel}
          onAdd={(slot) => {
            const at = breaks.filter((b) => b.startMin < slot.startMin).length;
            setBreaks([...breaks, slot].sort((a, b) => a.startMin - b.startMin));
            // The part that was split keeps its choices on both sides.
            setSegs((all) => [
              ...all.slice(0, at),
              copySeg(all[at]!),
              copySeg(all[at]!),
              ...all.slice(at + 1),
            ]);
            setSel(at);
          }}
          onChange={(i, slot) => setBreaks(breaks.map((b, j) => (j === i ? slot : b)))}
          onRemove={(i) => {
            setBreaks(breaks.filter((_, j) => j !== i));
            setSegs((all) => [...all.slice(0, i + 1), ...all.slice(i + 2)]);
            setSel(Math.max(0, Math.min(sel, i)));
          }}
          onReorder={(i, styles) =>
            setSegs((all) => all.map((x, j) => (j === i ? { ...x, styles } : x)))
          }
        />
      </section>

      <section className="card stack" aria-labelledby="pl-genres">
        <div className="card-head">
          <h2 id="pl-genres">Genres</h2>
          <span className="muted small">Songs in a row</span>
        </div>
        <div className={segs.length > 1 ? 'tabbed' : undefined}>
          <PartTabs spans={segmentSpans(planned, breaks)} selected={curIndex} onSelect={setSel} />
          <div
            id={PART_PANEL}
            {...(segs.length > 1
              ? { role: 'tabpanel', 'aria-labelledby': `part-tab-${curIndex}` }
              : {})}
          >
            <GenreRows
              key={curIndex}
              styles={cur.styles}
              capOf={(id) => cur.ratio[id] ?? cur.master}
              onStyles={(styles) => patch({ styles })}
              onCap={(id, n) => patch({ ratio: { ...cur.ratio, [id]: n } })}
            />
          </div>
        </div>
        {cur.styles.length === 0 ? (
          <p className="error" role="alert">
            Pick at least one style.
          </p>
        ) : null}
      </section>

      <details
        className="card"
        id="playlist"
        open={loc.hash === '#playlist' || !!shared || undefined}
      >
        <summary aria-label="Start from playlists">
          <span aria-hidden="true">♫ Start from playlists</span>
        </summary>
        <div className="playlist-grid">
          {PLAYLIST_ROWS.flat().map((id) =>
            everyStyle.includes(id) ? (
              <PlaylistInput
                key={id}
                style={id}
                label={`Playlist link for ${STYLE_PRESETS.find((p) => p.id === id)!.label}`}
                value={lists[id] ?? ''}
                onChange={(v) => setLists({ ...lists, [id]: v })}
                id={id}
                onTracks={onTracks}
                onStatus={onStatus}
                missing={playlistsUsed && !covered.has(genreOfStyle(id))}
              />
            ) : (
              <span key={id} aria-hidden="true" />
            ),
          )}
        </div>
        {visible.length > 0 ? (
          <>
            <SongList
              songs={visible}
              onChange={(next) => {
                setSorted(true);
                setSongs([
                  ...(next as StyledSong[]),
                  ...songs.filter((x) => !order.includes(x.style)),
                ]);
              }}
              activeCount={activeCount}
              label="Playlist songs"
            />
            <p className="muted small playlist-budget" aria-live="polite">
              {Math.round(Math.min(used, budgetMs + 1) / 60000)} / {planned - 1} min
            </p>
          </>
        ) : null}
        {coverageProblem && visible.length > 0 ? (
          <p className="error" role="alert">
            {coverageProblem}
          </p>
        ) : null}
      </details>

      <ErrorLine error={error} />
      <div className="action-bar">
        <p className={problem ? 'error' : 'muted small'} role="status">
          {problem ?? 'Ready. These settings are saved with the event.'}
        </p>
        <button type="submit" className="btn primary" disabled={!ready} aria-busy={busy}>
          {busy ? 'Creating…' : 'Create event'}
        </button>
      </div>
    </form>
  );
}
