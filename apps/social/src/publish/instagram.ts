/**
 * Publishing a carousel on @qroove_official over the Instagram-Login API (graph.instagram.com),
 * the same flow as UnTXT's ig-client: one container per frame, a CAROUSEL container with the
 * caption, then media_publish. Nothing is on the account until media_publish. A publish whose
 * answer is lost is "check-instagram", never retried blind (it may have gone out).
 */
const IG_HOST = 'https://graph.instagram.com/v24.0';
const FB_HOST = 'https://graph.facebook.com/v24.0';

export interface IgEnv {
  token: string;
  /** The IG professional account id. Set it to publish with a Facebook-Login (Page) token on
   *  graph.facebook.com: new Meta apps cannot use Instagram Login. Unset: graph.instagram.com, me. */
  igUserId?: string;
  fetchImpl?: typeof fetch;
  wait?: (ms: number) => Promise<void>;
}

async function call<T>(
  e: IgEnv,
  path: string,
  method: 'GET' | 'POST',
  params: Record<string, string>,
): Promise<T> {
  const u = new URL(`${e.igUserId ? FB_HOST : IG_HOST}/${path}`);
  const body = new URLSearchParams({ ...params, access_token: e.token });
  const r =
    method === 'GET'
      ? await (e.fetchImpl ?? fetch)(`${u}?${body}`, { signal: AbortSignal.timeout(60000) })
      : await (e.fetchImpl ?? fetch)(u, { method, body, signal: AbortSignal.timeout(60000) });
  const j = (await r.json().catch(() => null)) as (T & { error?: { message: string } }) | null;
  if (!r.ok || !j || j.error)
    throw new Error(`Instagram ${path}: HTTP ${r.status} ${j?.error?.message ?? ''}`.trim());
  return j;
}

async function ready(e: IgEnv, id: string): Promise<void> {
  const wait = e.wait ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  for (let i = 0; i < 30; i += 1) {
    const s = await call<{ status_code: string }>(e, id, 'GET', { fields: 'status_code' });
    if (s.status_code === 'FINISHED') return;
    if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED')
      throw new Error(`container ${id}: ${s.status_code}`);
    await wait(2000);
  }
  throw new Error(`container ${id} not ready`);
}

export class PublishUnknown extends Error {}

export async function publishCarousel(
  e: IgEnv,
  imageUrls: string[],
  caption: string,
): Promise<string> {
  if (imageUrls.length < 2 || imageUrls.length > 10)
    throw new Error('a carousel takes 2 to 10 images');
  const me = e.igUserId ?? 'me';
  const children: string[] = [];
  for (const url of imageUrls) {
    const c = await call<{ id: string }>(e, `${me}/media`, 'POST', {
      image_url: url,
      is_carousel_item: 'true',
    });
    await ready(e, c.id);
    children.push(c.id);
  }
  const parent = await call<{ id: string }>(e, `${me}/media`, 'POST', {
    media_type: 'CAROUSEL',
    children: children.join(','),
    caption,
  });
  await ready(e, parent.id);
  try {
    const done = await call<{ id: string }>(e, `${me}/media_publish`, 'POST', {
      creation_id: parent.id,
    });
    return done.id;
  } catch (err) {
    throw new PublishUnknown((err as Error).message);
  }
}
