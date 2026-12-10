import { Headphones } from 'lucide-react';
import type { EventPublicView } from '@qroove/contracts';
import { useState } from 'react';
import { EmbedPlayer } from '../player/EmbedPlayer';
import { sourceOf } from '../player/embed';

/**
 * Silent parties: a guest plays the song the organiser is playing, on their own phone and
 * earphones, from where the room is in it. Listening only; the queue and playback stay the
 * organiser's. The provider's official player runs on this device; nothing goes through Qroove.
 */
export function ListenAlong({ view, serverNow }: { view: EventPublicView; serverNow: number }) {
  const [on, setOn] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const np = view.nowPlaying;
  const source = view.state === 'ACTIVE' ? sourceOf(np?.listenUrl) : null;
  if (!np && !on) return null;
  return (
    <div className="listen-along">
      <button
        type="button"
        className={`btn small${on ? ' on' : ''}`}
        aria-pressed={on}
        onClick={() => {
          setProblem(null);
          setOn(!on);
        }}
      >
        <Headphones size={16} aria-hidden="true" /> {on ? 'Stop listening' : 'Listen along'}
      </button>
      {on ? (
        source && np ? (
          <EmbedPlayer
            key={np.track.requestId}
            source={{
              ...source,
              startMs: Math.max(0, serverNow - np.startedAt),
            }}
            spotify={null}
            onPlaying={() => setProblem(null)}
            onEnded={() => {}}
            onFailed={(why) =>
              setProblem(
                why === 'preview' || why === 'account'
                  ? 'Spotify only plays a preview here. Sign in to Spotify in this browser to hear the whole song.'
                  : 'This song will not play here. You will hear the next one.',
              )
            }
          />
        ) : (
          <p className="muted small">
            {view.radio
              ? 'The room is on the radio fallback, which cannot be listened along to here.'
              : 'Waiting for the next song.'}
          </p>
        )
      ) : (
        <p className="muted small">For silent parties: hear the music on your own earphones.</p>
      )}
      {problem ? <p className="muted small">{problem}</p> : null}
    </div>
  );
}
