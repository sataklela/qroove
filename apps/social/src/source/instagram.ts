/**
 * Finding dance-social posts on Instagram, through the official Graph API only (no scraping).
 * Tree A in docs/src/knowledge/instagram-dance-lane.md.
 *
 *  - Seed accounts: Business Discovery reads a public business/creator account's recent posts,
 *    with its handle (the credit).
 *  - Hashtags: Hashtag Search (top media). Hashtag media carry no username, so the handle is
 *    resolved through oEmbed; a post whose author cannot be resolved is dropped (no credit, no post).
 *
 * Needs a Facebook-Login token for the Instagram professional account (IG_FB_TOKEN, IG_FB_USER_ID),
 * with instagram_basic, pages_show_list and the Instagram Public Content Access feature.
 */
export interface Candidate {
  id: string;
  handle: string;
  permalink: string;
  caption: string;
  timestamp: string;
  likes: number;
  comments: number;
  via: string;
}

export interface GraphEnv {
  token: string;
  userId: string;
  version?: string;
  fetchImpl?: typeof fetch;
}

const host = (e: GraphEnv) => `https://graph.facebook.com/${e.version ?? 'v24.0'}`;

async function get<T>(e: GraphEnv, path: string, params: Record<string, string>): Promise<T> {
  const u = new URL(`${host(e)}/${path}`);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  u.searchParams.set('access_token', e.token);
  const r = await (e.fetchImpl ?? fetch)(u, { signal: AbortSignal.timeout(30000) });
  const j = (await r.json().catch(() => null)) as (T & { error?: { message: string } }) | null;
  if (!r.ok || !j || j.error)
    throw new Error(`Graph ${path}: HTTP ${r.status} ${j?.error?.message ?? ''}`.trim());
  return j;
}

interface Media {
  id: string;
  caption?: string;
  permalink: string;
  timestamp: string;
  like_count?: number;
  comments_count?: number;
  media_type?: string;
}
const FIELDS = 'id,caption,permalink,timestamp,like_count,comments_count,media_type';

export async function fromAccount(e: GraphEnv, handle: string, limit = 12): Promise<Candidate[]> {
  const j = await get<{ business_discovery: { username: string; media?: { data: Media[] } } }>(
    e,
    e.userId,
    {
      fields: `business_discovery.username(${handle}){username,media.limit(${limit}){${FIELDS}}}`,
    },
  );
  const bd = j.business_discovery;
  return (bd.media?.data ?? []).map((m) => toCandidate(m, bd.username, `account:${handle}`));
}

export async function fromHashtag(e: GraphEnv, tag: string, limit = 25): Promise<Candidate[]> {
  const found = await get<{ data: { id: string }[] }>(e, 'ig_hashtag_search', {
    user_id: e.userId,
    q: tag,
  });
  const id = found.data[0]?.id;
  if (!id) return [];
  const j = await get<{ data: Media[] }>(e, `${id}/top_media`, {
    user_id: e.userId,
    fields: FIELDS,
    limit: String(limit),
  });
  const out: Candidate[] = [];
  for (const m of j.data) {
    const handle = await authorOf(e, m.permalink).catch(() => null);
    if (handle) out.push(toCandidate(m, handle, `tag:${tag}`));
  }
  return out;
}

/** oEmbed gives the author of a public post. */
export async function authorOf(e: GraphEnv, permalink: string): Promise<string | null> {
  const j = await get<{ author_name?: string }>(e, 'instagram_oembed', {
    url: permalink,
    fields: 'author_name',
  });
  const h = j.author_name?.replace(/^@/, '').trim();
  return h && /^[A-Za-z0-9._]{1,30}$/.test(h) ? h : null;
}

function toCandidate(m: Media, handle: string, via: string): Candidate {
  return {
    id: m.id,
    handle,
    permalink: m.permalink,
    caption: (m.caption ?? '').slice(0, 2200),
    timestamp: m.timestamp,
    likes: m.like_count ?? 0,
    comments: m.comments_count ?? 0,
    via,
  };
}
