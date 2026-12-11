/**
 * The voice gate: every caption is scored by the UnTXT API's full Analysis, as UnTXT's own news
 * captions are. Fails closed: no score, no post. Pass: score below 0.20 (UnTXT tree D).
 */
export const VOICE_LIMIT = 0.2;
const ENDPOINT = 'https://www.untxt.uk/api/external/v1/detect';

export type VoiceScore = (text: string) => Promise<number>;

export function liveVoice(env = process.env): VoiceScore {
  return async (text) => {
    const key = env.UNTXT_QROOVE_API_KEY;
    if (!key) throw new Error('UnTXT API: UNTXT_QROOVE_API_KEY is not set');
    let last = 'no answer';
    for (let i = 0; i < 2; i += 1) {
      try {
        const r = await fetch(env.UNTXT_API_URL ?? ENDPOINT, {
          method: 'POST',
          signal: AbortSignal.timeout(280000),
          headers: { 'content-type': 'application/json', 'x-api-key': key },
          body: JSON.stringify({ text }),
        });
        const j = (await r.json().catch(() => null)) as { score?: number; error?: string } | null;
        if (r.ok && typeof j?.score === 'number') return j.score;
        last = `HTTP ${r.status} ${j?.error ?? ''}`;
        if (r.status >= 400 && r.status < 500 && r.status !== 429) break;
      } catch (err) {
        last = (err as Error).message;
      }
    }
    throw new Error(`UnTXT API could not score the caption: ${last}`);
  };
}
