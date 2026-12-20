# Instagram lane (qroovy comics)

> **Paused since 2026-12-20, until further notice (owner's decision: no budget for daily comics).** Crons commented out, switches at 0, Anthropic Qroove workspace capped at $1/month. Restart only on the owner's word: uncomment the two `deploy` crons, set the switches, raise the workspace limit.

Decision trees: [knowledge/instagram-dance-lane](/knowledge/instagram-dance-lane). ADR 0031.

## The day

| London time     | What happens                                                                                               | Code                          |
| --------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------- |
| 08:00           | Scan: read sources, filter, judge, compose, render, gate, queue one post for the next slot (Tue–Fri 09:00) | `apps/social/scripts/scan.ts` |
| every 5 minutes | Publish what is due; hold anything more than 12 h late                                                     | `scripts/publish-due.ts`      |

## Switches and secrets

All in `/srv/qroove/secrets/social.env` (mode 600, owner `deploy`). Values never in git, chat or logs.

| Variable                       | Does                                                                                                                         |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `QROOVE_IG_SCAN=1`             | Runs the daily scan. Posts nothing.                                                                                          |
| `QROOVE_IG_PUBLISH=1`          | Posts what is due.                                                                                                           |
| `QROOVE_IG_ORIGINALS=1`        | On a day with no sourced post, compose an original comic (no credit).                                                        |
| `QROOVE_IG_TOKEN`              | Instagram-Login token for `@qroove_official` (`instagram_business_basic`, `instagram_business_content_publish`). Publishing. |
| `IG_FB_TOKEN`, `IG_FB_USER_ID` | Never-expiring token of system user `qroove-ig-lane` (Sataklela OÜ portfolio; assets: app Qroove Publishing + `@qroove_official`, Content and Insights only; scopes `instagram_basic`, `instagram_content_publish`, `business_management`) and the IG account id `17841410521085799`. Publishing when `QROOVE_IG_TOKEN` is unset; sources once App Review allows them. |
| `ANTHROPIC_API_KEY`            | Writer and judges.                                                                                                           |
| `UNTXT_QROOVE_API_KEY`         | UnTXT API key (internal org `sataklela-101070`, unlimited) for the voice gate.                                               |
| `SOCIAL_DIR`                   | Default `/srv/qroove/social` (`state.json`, `media/`).                                                                       |
| `SOCIAL_MEDIA_BASE`            | Default `https://qroove.sataklela.com/social-media`.                                                                         |

On the Coolify app: a **directory mount** (Storages) of `/srv/qroove/social/media` at `/data/social-media`, and
`SOCIAL_MEDIA_DIR=/data/social-media`, then redeploy. Coolify ignores `-v` in custom Docker options. Check:
`curl -sI https://qroove.sataklela.com/social-media/<a frame>.jpg` must be `200` **and `content-type: image/jpeg`**;
a `200 text/html` is the web app's fallback page, meaning the mount is missing.

### Renewing the token

Business settings (Sataklela OÜ) → System users → `qroove-ig-lane` → Revoke tokens, then Generate token: app
Qroove Publishing (id `1495680838563872`; there are two apps with that name), expiry Never, the three scopes
above. Move it into `social.env` without pasting it in chat. Check:
`curl -s "https://graph.facebook.com/v21.0/$IG_FB_USER_ID?fields=username" -H "Authorization: Bearer $IG_FB_TOKEN"`.

### Reading other accounts (sources)

Hashtag search needs Meta's **Instagram Public Content Access** feature, and `business_discovery` needs advanced
access, so both need App Review (and business verification) of Qroove Publishing. Until then the scan reads nothing,
and only `QROOVE_IG_ORIGINALS=1` produces posts.

## Cron (host, user `deploy`)

```
CRON_TZ=Europe/London
0 8 * * *   cd /srv/qroove/lane/apps/social && set -a && . /srv/qroove/secrets/social.env && set +a && npx tsx scripts/scan.ts >> /var/log/qroove-ig.log 2>&1
*/5 * * * * cd /srv/qroove/lane/apps/social && set -a && . /srv/qroove/secrets/social.env && set +a && npx tsx scripts/publish-due.ts >> /var/log/qroove-ig.log 2>&1
```

`/srv/qroove/lane` is a checkout of `main` (`git pull && pnpm install` after a merge). Chromium comes
from the Playwright cache (`npx playwright install chromium` once) or `CHROMIUM_PATH`.

## By hand

- Samples of every gag: `pnpm --filter @qroove/social samples out/samples`.
- One post from a sample source, nothing posted, voice stubbed: `npx tsx scripts/dry-run.ts out/dry [gag]`.
- Queue: `jq '.posts[-3:]' /srv/qroove/social/state.json`. Hold a post: set its `status` to `held`.
- Someone asks not to be featured: add the handle to `optOut` in `apps/social/data/sources.json`.
- `check-instagram`: look at the account; if it is live, set `status` to `published`, else `queued`.
