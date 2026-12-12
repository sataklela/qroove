/**
 * Publish what is due (every 5 minutes, cron on the VPS). Off unless QROOVE_IG_PUBLISH=1.
 * A post more than 12 hours past its slot is held, not posted late (tree F).
 */
import { isLate } from '../src/schedule.js';
import { publishCarousel, PublishUnknown } from '../src/publish/instagram.js';
import { load, save } from '../src/store.js';

const env = process.env;
if (env.QROOVE_IG_PUBLISH !== '1') process.exit(0);
// Instagram-Login token, or else the Facebook-Login token the scan uses (with the IG account id).
const token = env.QROOVE_IG_TOKEN || env.IG_FB_TOKEN;
const igUserId = env.QROOVE_IG_TOKEN ? undefined : env.IG_FB_USER_ID;
const base = env.SOCIAL_MEDIA_BASE ?? 'https://qroove.sataklela.com/social-media';
if (!token) {
  console.error('[publish] neither QROOVE_IG_TOKEN nor IG_FB_TOKEN is set');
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
      { token, ...(igUserId ? { igUserId } : {}) },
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
