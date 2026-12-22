# Firebase

| Item        | Value                                                                                                                           |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Project     | `qroove-sataklela` (Spark plan, no billing)                                                                                     |
| Database    | Firestore Native, `(default)`, multi-region `eur3`                                                                              |
| Rules       | Deny all. Browsers never talk to Firestore; only the server does, via Admin SDK                                                 |
| Server user | `qroove-server@qroove-sataklela.iam.gserviceaccount.com`, role `datastore.user`                                                 |
| Credentials | Key JSON, base64 in the Coolify variable `FIREBASE_SERVICE_ACCOUNT_B64` (app `qroove-web`); local copy `.secrets/` (gitignored) |

## Operations

- Deploy rules and indexes: `firebase deploy --only firestore --project qroove-sataklela`.
- Local development and tests use the emulator (`pnpm --filter @qroove/server test:emulator`) or the memory
  repository; never point tests at the production project.
- Spark-plan quotas: 50,000 document reads and 20,000 writes a day, reset around midnight Pacific time
  (08:00 UTC in winter, 07:00 in summer). See [When the quota runs out](#when-the-quota-runs-out).
- No TTL policies (they need billing); retention is done by the server's purge job, see
  [Backup and retention](/runbook/backup).

## When the quota runs out

Signs: the site opens and `/api/health` is 200 (it does not use the database, on purpose: a failing health
check would only add failed deploys), but codes, new events and song starts fail. The app shows "Qroove cannot
reach its database right now" (`BUSY`, 503), and the log has `Firestore quota exceeded`.

1. Confirm: `docker logs <qroove-web container> 2>&1 | grep -c 'quota exceeded'`.
2. Restore: wait for the reset, or have the owner enable billing (Blaze) with a budget alert. No code change
   or restart brings reads back.
3. Find the use: count API calls per route since the reset in `/data/coolify/proxy/access.log*`, and check that
   only one Qroove server is running (`docker ps | grep qroove`).

**What keeps reads low.** Firestore bills every document returned, so the server keeps the songs of recent
events in memory (`db/firestore/cache.ts`) and reads one event document to check they are current. That is safe
only while two rules hold: a write to a request bumps the event's `version` in the same transaction, and a join
adds to `codenames`. `test/integration/firestore-reads.test.ts` holds the budget.

**What keeps commands fast.** One round trip to Firestore takes about 0.4 s (measured 2026-12-22), so a command
loads what it needs together (`EventTx.prefetch`), not one document after another. The same test file holds
adding a song to one round trip.

**Not covered:** a used-up _write_ quota (20,000 a day) is met at commit, where the SDK still retries for
minutes. An open player writes a heartbeat every 10 s, about 8,600 a day if left running.

**2026-12-21 outage.** Most likely cause (Google's usage graphs need billing, so this is worked out from the
code and the access log): every song change, settings change and screen refresh re-read the event's whole song
list. A day of testing (13 new events, 59 settings changes, 218 console loads) reached the limit at 23:19 UTC in the
middle of an event. The SDK then retried inside transactions for minutes, which held up everything behind
them. The owner chose to stay on the free plan; reads were cut instead.

## Rotating the service-account key

1. Create a new key for the service account in Google Cloud IAM; base64 it (`base64 -w0 key.json`).
2. Set `FIREBASE_SERVICE_ACCOUNT_B64` in Coolify (see [Deploy](/runbook/deploy)) and redeploy; check the logs
   for the purge line. **Add roles, never edit or replace them** on the service account (2026-11-19 outage).
3. Delete the old key in IAM.
