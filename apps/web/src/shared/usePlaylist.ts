import { useEffect, useState } from 'react';
import { api, ApiError, type PlaylistSong } from './api';

export type PlaylistState =
  | { status: 'idle' | 'loading'; tracks: PlaylistSong[]; error: null }
  | { status: 'ready'; tracks: PlaylistSong[]; error: null }
  | { status: 'error'; tracks: PlaylistSong[]; error: ApiError | null };

const EMPTY: PlaylistSong[] = [];
const IDLE: PlaylistState = { status: 'idle', tracks: EMPTY, error: null };
const LOADING: PlaylistState = { status: 'loading', tracks: EMPTY, error: null };
/** Share sheets often paste words around the link, so the first link in the text is used. */
const linkIn = (text: string) => /https?:\/\/\S+/i.exec(text)?.[0] ?? '';

/** Loads a public playlist or song link once it has stopped changing (so pasting loads it straight away). */
export function usePlaylist(url: string): PlaylistState {
  const link = linkIn(url);
  const [done, setDone] = useState<{ link: string; state: PlaylistState } | null>(null);
  useEffect(() => {
    if (!link) return;
    const ctl = new AbortController();
    // One quiet retry: a slow or briefly failing playlist page should not lose the organiser's songs.
    const load = () =>
      api.resolvePlaylist(link, ctl.signal).catch(async (e: unknown) => {
        const transient =
          !(e instanceof ApiError) || e.status === 0 || e.status === 429 || e.status >= 500;
        if (!transient || ctl.signal.aborted) throw e;
        await new Promise((r) => setTimeout(r, 1500));
        if (ctl.signal.aborted) throw new DOMException('aborted', 'AbortError');
        return api.resolvePlaylist(link, ctl.signal);
      });
    const t = setTimeout(() => {
      load()
        .then((r) => setDone({ link, state: { status: 'ready', tracks: r.tracks, error: null } }))
        .catch((e: unknown) => {
          if (e instanceof DOMException && e.name === 'AbortError') return;
          setDone({
            link,
            state: { status: 'error', tracks: EMPTY, error: e instanceof ApiError ? e : null },
          });
        });
    }, 400);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [link]);
  if (!link) return IDLE;
  if (done?.link === link) return done.state;
  return LOADING;
}
