import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  PUBLIC_BASE_URL: z.string().default('http://localhost:3000'),
  REPO_DRIVER: z.enum(['memory', 'firestore']).optional(),
  FIREBASE_PROJECT_ID: z.string().optional(),
  FIREBASE_SERVICE_ACCOUNT_B64: z.string().optional(),
  GOOGLE_APPLICATION_CREDENTIALS: z.string().optional(),
  FIRESTORE_EMULATOR_HOST: z.string().optional(),
  COOKIE_SECRET: z.string().optional(),
  /** Test rigs only (ignored in production): e2e and load runs share one IP. */
  RATE_LIMIT_OFF: z.enum(['1']).optional(),
  CRON_SECRET: z.string().optional(),
  // Rendered Instagram frames from apps/social, served at /social-media/ (a Coolify volume).
  SOCIAL_MEDIA_DIR: z.string().optional(),
  SPOTIFY_CLIENT_ID: z.string().optional(),
  SPOTIFY_CLIENT_SECRET: z.string().optional(),
  SPOTIFY_DEV_CLIENT_ID: z.string().optional(),
  /** Google OAuth client (Web application) for guests' own YouTube playlists; without it only public channels work. */
  GOOGLE_OAUTH_CLIENT_ID: z.string().optional(),
  GOOGLE_OAUTH_CLIENT_SECRET: z.string().optional(),
  /** YouTube Data API v3 key (restricted to that API); without it songs play only via Spotify. */
  YOUTUBE_API_KEY: z.string().optional(),
  /** Override the house playlists of `packages/config` (starter songs, ADR 0027). */
  STARTER_PLAYLIST_SALSA: z.string().url().optional(),
  STARTER_PLAYLIST_BACHATA: z.string().url().optional(),
  /** SHA-256 fingerprints (AA:BB:…) of the Android signing cert(s), comma-separated; enables /.well-known/assetlinks.json. */
  ANDROID_CERT_SHA256: z.string().optional(),
  RAILWAY_GIT_COMMIT_SHA: z.string().optional(),
  /** Set by Coolify as a build arg; the Dockerfile carries it into the runtime env. */
  SOURCE_COMMIT: z.string().optional(),
  WEB_DIST: z.string().optional(),
  DOCS_DIST: z.string().optional(),
});

export type Env = z.infer<typeof schema> & { REPO_DRIVER: 'memory' | 'firestore' };

const blank = (v: string | undefined) => (v === '' ? undefined : v);

export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const cleaned = Object.fromEntries(Object.entries(source).map(([k, v]) => [k, blank(v)]));
  const parsed = schema.parse(cleaned);
  const hasCreds = Boolean(
    parsed.FIREBASE_SERVICE_ACCOUNT_B64 ||
    parsed.GOOGLE_APPLICATION_CREDENTIALS ||
    parsed.FIRESTORE_EMULATOR_HOST,
  );
  return { ...parsed, REPO_DRIVER: parsed.REPO_DRIVER ?? (hasCreds ? 'firestore' : 'memory') };
}
