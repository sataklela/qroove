import { YouTubeMatcher } from './ingestion/providers/youtube.js';
import webPkg from '../../web/package.json' with { type: 'json' };
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import compress from '@fastify/compress';
import helmet from '@fastify/helmet';
import Fastify, { type FastifyInstance } from 'fastify';
import { createRepository } from './db/index.js';
import type { Repository } from './db/ports.js';
import { systemClock, type Clock } from './domain/clock.js';
import { randomIds } from './domain/ids.js';
import { registerErrors } from './api/errors.js';
import { registerRoutes } from './api/routes.js';
import { registerGoogleAuth } from './api/googleAuth.js';
import { registerSpotifyAuth } from './api/spotifyAuth.js';
import { AppHandoff, registerAppHandoff } from './api/appHandoff.js';
import { parseEnv, type Env } from './env.js';
import { runPurge, schedulePurge, secretMatches } from './maintenance/purge.js';
import { BRAND, STARTER_PLAYLISTS } from '@qroove/config';
import { createStarter } from './ingestion/starter.js';
import { createIngestion } from './ingestion/index.js';
import type { FetchLike } from './ingestion/fetch.js';
import { EventBus } from './realtime/bus.js';
import { RateLimiter } from './security/rateLimit.js';
import { createSecurity } from './security/tokens.js';
import { registerStatic } from './static.js';

// The product version is the web app's: bumped on every release, bundled in at build.
export const VERSION: string = webPkg.version;

const here = dirname(fileURLToPath(import.meta.url));

export interface AppOverrides {
  repo?: Repository;
  clock?: Clock;
  fetch?: FetchLike;
  /** Run the retention purge now and every 6 h (the entry point turns this on). */
  schedulePurge?: boolean;
}

export async function buildApp(
  env: Env = parseEnv(),
  overrides: AppOverrides = {},
): Promise<FastifyInstance> {
  const app = Fastify({
    bodyLimit: 16 * 1024,
    // Railway terminates TLS in front of us; trust it for the client IP used by rate limits.
    trustProxy: true,
    logger:
      env.NODE_ENV === 'test'
        ? false
        : {
            redact: {
              paths: [
                'req.headers.authorization',
                'req.headers.cookie',
                'res.headers["set-cookie"]',
                '*.token',
                '*.secret',
              ],
              censor: '[redacted]',
            },
          },
  });

  await app.register(helmet, {
    // YouTube's embed refuses to play without a referrer. Only the origin is sent cross-origin.
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: [
          "'self'",
          'data:',
          'https://i.scdn.co',
          'https://*.mzstatic.com',
          'https://i.ytimg.com',
        ],
        // Radio fallback: the browser plays the station's public listener URL directly (ADR 0023).
        mediaSrc: [
          "'self'",
          'blob:',
          'data:',
          'https://s3.radio.co',
          'https://*.radio.co',
          'https://stream.zeno.fm',
          'https://*.surfernetwork.com',
        ],
        connectSrc: [
          "'self'",
          'https://api.spotify.com',
          'https://public.radio.co',
          'https://api.zeno.fm',
        ],
        styleSrc: ["'self'", "'unsafe-inline'"],
        // Official players only (see ADR 0017); no audio ever passes through this server.
        scriptSrc: ["'self'", 'https://www.youtube.com', 'https://sdk.scdn.co'],
        frameSrc: ['https://www.youtube.com', 'https://open.spotify.com', 'https://sdk.scdn.co'],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        upgradeInsecureRequests: null,
      },
    },
  });
  // VitePress emits small inline bootstrap scripts, so /docs needs 'unsafe-inline' for scripts.
  app.addHook('onSend', async (req, reply) => {
    const csp = reply.getHeader('content-security-policy');
    if (typeof csp === 'string' && (req.url === '/docs' || req.url.startsWith('/docs/'))) {
      reply.header(
        'content-security-policy',
        csp.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'"),
      );
    }
  });
  await app.register(compress);

  const clock = overrides.clock ?? systemClock;
  const repo = overrides.repo ?? (await createRepository(env));
  const limiter = new RateLimiter(() => clock.now());
  const spotify =
    (env.SPOTIFY_CLIENT_ID ?? env.SPOTIFY_DEV_CLIENT_ID) && env.SPOTIFY_CLIENT_SECRET
      ? {
          id: (env.SPOTIFY_CLIENT_ID ?? env.SPOTIFY_DEV_CLIENT_ID)!,
          secret: env.SPOTIFY_CLIENT_SECRET,
        }
      : undefined;
  const bus = new EventBus(repo);
  registerErrors(app);
  const sec = createSecurity({
    publicBaseUrl: env.PUBLIC_BASE_URL,
    production: env.NODE_ENV === 'production',
    cookieSecret: env.COOKIE_SECRET,
  });
  const doFetch: FetchLike = overrides.fetch ?? ((url, init) => fetch(url, init));
  const handoff = new AppHandoff();
  registerAppHandoff(app, handoff, sec);
  registerSpotifyAuth(app, {
    handoff,
    base: env.PUBLIC_BASE_URL.replace(/\/$/, ''),
    creds: spotify,
    cookieSecret: env.COOKIE_SECRET,
    doFetch,
    sec,
    limit: (key, max, windowMs) =>
      env.RATE_LIMIT_OFF === '1' && env.NODE_ENV !== 'production'
        ? undefined
        : limiter.check(key, max, windowMs),
  });
  registerGoogleAuth(app, {
    handoff,
    base: env.PUBLIC_BASE_URL.replace(/\/$/, ''),
    creds:
      env.GOOGLE_OAUTH_CLIENT_ID && env.GOOGLE_OAUTH_CLIENT_SECRET
        ? { id: env.GOOGLE_OAUTH_CLIENT_ID, secret: env.GOOGLE_OAUTH_CLIENT_SECRET }
        : undefined,
    cookieSecret: env.COOKIE_SECRET,
    doFetch,
    sec,
    limit: (key, max, windowMs) =>
      env.RATE_LIMIT_OFF === '1' && env.NODE_ENV !== 'production'
        ? undefined
        : limiter.check(key, max, windowMs),
  });
  const ingestion = createIngestion({ fetch: doFetch, now: () => clock.now(), spotify });
  registerRoutes(app, {
    deps: { repo, clock, ids: randomIds },
    env,
    ingestion,
    starter: createStarter({
      resolvePlaylist: (url) => ingestion.resolvePlaylist(url),
      now: () => clock.now(),
      playlists: {
        ...STARTER_PLAYLISTS,
        ...(env.STARTER_PLAYLIST_SALSA
          ? { salsa: [env.STARTER_PLAYLIST_SALSA], salsa_nl: [] }
          : {}),
        ...(env.STARTER_PLAYLIST_BACHATA
          ? { bachata: [env.STARTER_PLAYLIST_BACHATA], bachata_nl: [] }
          : {}),
      },
    }),
    youtube: new YouTubeMatcher(doFetch, env.YOUTUBE_API_KEY, repo, () => clock.now()),
    bus,
    sec,
    limiter,
  });
  // Internal: external schedulers (or an operator) can trigger retention with the shared secret.
  app.post('/api/internal/purge', async (req, reply) => {
    const h = req.headers['x-cron-secret'];
    if (!env.CRON_SECRET) return reply.code(404).send({ error: { code: 'NOT_FOUND' } });
    if (!secretMatches(typeof h === 'string' ? h : undefined, env.CRON_SECRET)) {
      return reply
        .code(401)
        .send({ error: { code: 'UNAUTHORISED', message: 'Not allowed.', action: '' } });
    }
    return runPurge(repo, clock);
  });
  let stopPurge: (() => void) | undefined;
  app.addHook('onReady', async () => {
    if (overrides.schedulePurge) stopPurge = schedulePurge(repo, clock, app.log);
  });
  app.addHook('onClose', async () => {
    stopPurge?.();
    bus.close();
    limiter.close();
    await repo.close();
  });

  app.get('/api/health', async () => ({
    ok: true,
    version: VERSION,
    commit: env.SOURCE_COMMIT ?? env.RAILWAY_GIT_COMMIT_SHA ?? null,
  }));

  // Digital Asset Links: proves the Android app and this site are the same owner (TWA, no URL bar).
  const androidCerts = (env.ANDROID_CERT_SHA256 ?? '')
    .split(',')
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean);
  app.get('/.well-known/assetlinks.json', async (_req, reply) => {
    reply.header('cache-control', 'public, max-age=300');
    return androidCerts.length === 0
      ? []
      : [
          {
            relation: [
              'delegate_permission/common.handle_all_urls',
              // Credential sharing between the site and the app (Play Console > Deep links).
              'delegate_permission/common.get_login_creds',
            ],
            target: {
              namespace: 'android_app',
              package_name: BRAND.android.packageId,
              sha256_cert_fingerprints: androidCerts,
            },
          },
        ];
  });

  await registerStatic(app, {
    web: env.WEB_DIST ?? resolve(here, '../../web/dist'),
    docs: env.DOCS_DIST ?? resolve(here, '../../../docs/.vitepress/dist'),
    socialMedia: env.SOCIAL_MEDIA_DIR,
  });

  return app;
}
