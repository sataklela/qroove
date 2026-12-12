# Instagram lane (qroovy comics)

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
| `IG_FB_TOKEN`, `IG_FB_USER_ID` | Facebook-Login token and the IG professional account id, for Business Discovery / Hashtag Search / oEmbed (sources).         |
| `ANTHROPIC_API_KEY`            | Writer and judges.                                                                                                           |
| `UNTXT_QROOVE_API_KEY`         | UnTXT API key (internal org `sataklela-101070`, unlimited) for the voice gate.                                               |
| `SOCIAL_DIR`                   | Default `/srv/qroove/social` (`state.json`, `media/`).                                                                       |
| `SOCIAL_MEDIA_BASE`            | Default `https://qroove.sataklela.com/social-media`.                                                                         |

On the Coolify app: mount `/srv/qroove/social/media` read-only at `/data/social-media` and set
`SOCIAL_MEDIA_DIR=/data/social-media`, then redeploy. Check: `curl -I https://qroove.sataklela.com/social-media/<a frame>.jpg` is 200.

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
