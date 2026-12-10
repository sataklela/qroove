import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { EventPublicView } from '@qroove/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';

const mounted: Array<{ kind: string; id: string; startMs?: number }> = [];
vi.mock('../player/embed', async (orig) => ({
  ...(await orig<typeof import('../player/embed')>()),
  mountEmbed: (_h: HTMLElement, s: { kind: string; id: string; startMs?: number }) => {
    mounted.push(s);
    return () => {};
  },
}));
const { ListenAlong } = await import('./ListenAlong');

const view = (over: Partial<EventPublicView> = {}) =>
  ({
    state: 'ACTIVE',
    radio: null,
    nowPlaying: {
      track: {
        requestId: 'r1',
        title: 'Song',
        artist: null,
        style: 'wcs',
        durationMs: null,
        artworkUrl: null,
        ownerNickname: null,
      },
      startedAt: 1_000,
      listenUrl: 'https://www.youtube.com/watch?v=abcdefghijk',
    },
    ...over,
  }) as EventPublicView;

describe('ListenAlong', () => {
  afterEach(() => {
    cleanup();
    mounted.length = 0;
  });

  it('plays nothing until the guest asks, then joins the song where the room is', () => {
    render(<ListenAlong view={view()} serverNow={61_000} />);
    expect(mounted).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: /Listen along/ }));
    expect(mounted).toEqual([{ kind: 'youtube', id: 'abcdefghijk', startMs: 60_000 }]);
    expect(screen.getByRole('button', { name: /Stop listening/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('offers no playback controls over the queue, and waits while paused', () => {
    render(<ListenAlong view={view({ state: 'PAUSED' })} serverNow={61_000} />);
    fireEvent.click(screen.getByRole('button', { name: /Listen along/ }));
    expect(mounted).toHaveLength(0);
    expect(screen.getByText('Waiting for the next song.')).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});
