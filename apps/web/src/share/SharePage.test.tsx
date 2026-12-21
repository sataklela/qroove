import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SharePage from './SharePage';
import {
  linkInText,
  rememberEvent,
  recentEvents,
  sharedForEvent,
  sharedForNewEvent,
} from './shared';

const SPOTIFY =
  'https://open.spotify.com/playlist/5y21OVKqYM9dZaTqUVnKNr?si=2chQ-wSZRRmiZd83k_s60g&utm_source=copy-link';
let states: Record<string, string>;

function Where() {
  const l = useLocation();
  return <p data-testid="where">{l.pathname + l.hash}</p>;
}

const open = (entry: string) =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/share" element={<SharePage />} />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  states = {};
  vi.stubGlobal('fetch', async (url: string) => {
    const slug = /\/api\/events\/([^/]+)\/public/.exec(url)?.[1];
    if (slug && states[slug]) return new Response(JSON.stringify({ state: states[slug] }));
    return new Response(JSON.stringify({ error: { code: 'NOT_FOUND' } }), { status: 404 });
  });
  // The page reads what the app (fragment) or the web share target (query) put in the address.
  window.history.replaceState(null, '', '/');
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('shared links', () => {
  it('finds the link in the words apps put around it', () => {
    expect(linkInText(`Check out this playlist on Spotify ${SPOTIFY}`)).toBe(SPOTIFY);
    expect(linkInText('no link here')).toBeNull();
  });

  it('remembers joined events for a few hours only', () => {
    rememberEvent('AAA111', 1_000);
    rememberEvent('BBB222', 2_000);
    expect(recentEvents(3_000).map((r) => r.slug)).toEqual(['BBB222', 'AAA111']);
    expect(recentEvents(2_000 + 19 * 3600_000)).toEqual([]);
  });
});

describe('SharePage', () => {
  it('sends a shared Spotify link to a live event this person is in', async () => {
    rememberEvent('ABC123');
    rememberEvent('OLD999');
    states = { ABC123: 'ACTIVE', OLD999: 'ENDED' };
    window.history.replaceState(null, '', `/share#t=${encodeURIComponent(`Listen ${SPOTIFY}`)}`);
    const user = userEvent.setup();
    open('/share');
    const add = await screen.findByRole('button', { name: /Add at ABC/ });
    expect(screen.queryByRole('button', { name: /Add at OLD/ })).toBeNull();
    await user.click(add);
    expect(screen.getByTestId('where')).toHaveTextContent('/e/ABC123');
    expect(sharedForEvent('abc123')).toBe(SPOTIFY);
    expect(sharedForEvent('OTHER1')).toBeNull();
  });

  it('starts a new event with the link in the chosen style (web share target, query)', async () => {
    window.history.replaceState(null, '', `/share?text=${encodeURIComponent(SPOTIFY)}`);
    const user = userEvent.setup();
    open('/share');
    expect(await screen.findByText(/not in an event on this device/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Other \(Musicality Exercise\)/ }));
    expect(screen.getByTestId('where')).toHaveTextContent('/new#playlist');
    expect(sharedForNewEvent()).toEqual({ link: SPOTIFY, style: 'other' });
    // The shared text does not stay in the address bar.
    expect(window.location.search).toBe('');
  });

  it('explains when the share has no music link', async () => {
    window.history.replaceState(
      null,
      '',
      `/share#t=${encodeURIComponent('https://example.com/x')}`,
    );
    open('/share');
    expect(screen.getByRole('alert')).toHaveTextContent(/Spotify, YouTube or Apple Music/);
    await waitFor(() => expect(screen.queryByRole('button', { name: /Add at/ })).toBeNull());
  });
});
