import { STYLE_PRESETS, type StyleId } from '@qroove/config';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../shared/api';
import { formatCode } from '../shared/code';
import { GenreSwatch } from '../shared/Genre';
import { isMusicLink, linkInText, recentEvents, stashShared } from './shared';

/**
 * Where a music link shared from another app lands (Android share sheet, or the installed web
 * app's share target). The text arrives in the fragment (`#t=`, the Android app) or the query
 * (`?text=`/`?url=`, the web share target); it is read once and removed from the address bar.
 * A guest sends it to an event they are in; an organiser starts a new event with it.
 */
function readShared(): string {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const q = new URLSearchParams(window.location.search);
  return [hash.get('t'), q.get('url'), q.get('text'), q.get('title')]
    .filter((x): x is string => !!x)
    .join(' ');
}

export default function SharePage() {
  const go = useNavigate();
  const [link] = useState(() => linkInText(readShared()));
  const [live, setLive] = useState<string[] | null>(null);

  useEffect(() => {
    // The shared text is not kept in history or the address bar.
    window.history.replaceState(null, '', '/share');
  }, []);

  useEffect(() => {
    let on = true;
    const recent = recentEvents();
    void Promise.all(
      recent.map((r) =>
        api
          .publicView(r.slug)
          .then((v) => (v.state !== 'ENDED' && v.state !== 'ARCHIVED' ? r.slug : null))
          .catch(() => null),
      ),
    ).then((slugs) => on && setLive(slugs.filter((s): s is string => !!s)));
    return () => {
      on = false;
    };
  }, []);

  if (!link || !isMusicLink(link)) {
    return (
      <div className="share-page">
        <h1>Share to Qroove</h1>
        <p role="alert">
          Qroove can take a Spotify, YouTube or Apple Music link to a song or a playlist. That share
          did not have one.
        </p>
        <Link className="btn" to="/">
          Home
        </Link>
      </div>
    );
  }

  const toEvent = (slug: string) => {
    stashShared({ link, to: { slug } });
    go(`/e/${slug}`);
  };
  const toNew = (style: StyleId) => {
    stashShared({ link, to: { style } });
    go('/new#playlist');
  };

  return (
    <div className="share-page">
      <h1>Share to Qroove</h1>
      <p className="muted small share-link">{link}</p>

      <section className="card" aria-labelledby="share-guest">
        <h2 id="share-guest">Add to my requests</h2>
        {live === null ? (
          <p role="status">Looking for your events…</p>
        ) : live.length === 0 ? (
          <p className="muted">
            You are not in an event on this device. Scan the room code first, then share again.
          </p>
        ) : (
          <ul className="share-events">
            {live.map((slug) => (
              <li key={slug}>
                <button type="button" className="btn primary" onClick={() => toEvent(slug)}>
                  Add at {formatCode(slug)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card" aria-labelledby="share-new">
        <h2 id="share-new">Start a new event with it</h2>
        <p className="muted small">Which style is this music for? You can add more styles next.</p>
        <div className="share-styles">
          {STYLE_PRESETS.map((s) => (
            <button
              key={s.id}
              type="button"
              className="btn share-style"
              onClick={() => toNew(s.id)}
            >
              <GenreSwatch style={s.id} size={18} label={false} />
              {s.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
