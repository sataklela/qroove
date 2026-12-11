/**
 * Publish what is due (every 5 minutes, cron on the VPS). Off unless QROOVE_IG_PUBLISH=1.
 * A post more than 12 hours past its slot is held, not posted late (tree F).
 */
import { isLate } from '../src/schedule.js';
import { publishCarousel, PublishUnknown } from '../src/publish/instagram.js';
import { load, save } from '../src/store.js';

const env = process.env;
if (env.QROOVE_IG_PUBLISH !== '1') process.exit(0);
const token = env.QROOVE_IG_TOKEN;
const base = env.SOCIAL_MEDIA_BASE ?? 'https://qroove.sataklela.com/social-media';
if (!token) {
  console.error('[publish] QROOVE_IG_TOKEN is not set');
  process.exit(1);
}
const now = new Date();
const state = load();
for (const p of state.posts.filter((x) => x.status === 'queued' && new Date(x.slot) <= now)) {
  if (isLate(p.slot, now)) {
    p.status = 'held';
    p.error = 'more than 12 hours past its slot';
    continue;
  }
  p.status = 'publishing';
  save(state);
  try {
    p.igMediaId = await publishCarousel(
      { token },
      p.frames.map((f) => `${base}/${f}`),
      p.caption,
    );
    p.status = 'published';
    console.log(`[publish] ${p.id} live as ${p.igMediaId}`);
  } catch (err) {
    p.status = err instanceof PublishUnknown ? 'check-instagram' : 'failed';
    p.error = (err as Error).message;
    console.error(`[publish] ${p.id}: ${p.status}: ${p.error}`);
  }
  save(state);
  break; // one a run
}
save(state);
