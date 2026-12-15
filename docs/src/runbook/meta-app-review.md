# Meta App Review: Qroove Publishing

Goal: let the Instagram lane read public dance posts (hashtags, and later named accounts) so the comics can reply to
and credit real socials. Today it can only publish originals. App: **Qroove Publishing**, id `1495680838563872`,
owned by the Sataklela OÜ business portfolio (`2507581756406030`). Lane: [instagram-lane](./instagram-lane).

## Decision tree

1. **Is the business verified?** Business settings → Security Centre → Business verification
   ("App requires access to permissions"). No → the owner verifies Sataklela OÜ (Estonian registry code,
   registered address, a document, domain or phone check). Review cannot start before this.
2. **Are the app's basics complete?** App settings → Basic: privacy policy, terms, data-deletion URL, icon,
   category, contact email. No → fill them from the table below.
3. **What to request?** Only what the lane calls:
   - **Instagram Public Content Access** (feature): `ig_hashtag_search` and `{hashtag}/top_media`. Needed.
   - `instagram_basic`, advanced access: reading the hashtag media fields and `business_discovery`. Needed.
   - `instagram_content_publish`, `business_management`: publishing works with standard access for our own
     account through the system user. Request advanced access only if Meta's form asks for it alongside the rest.
   - Nothing for messages, comments or insights. Do not ask for more than the lane uses.
4. **Screencast and notes ready?** No → record them from the script below.
5. **Submit**, by the owner. Answer the data-handling questions from the table below.
6. **Rejected?** Read the reason, fix only that, and resubmit. **Approved?** Add hashtags and accounts to
   `apps/social/data/sources.json`; the next 08:00 scan reads them.

## App settings → Basic

| Field                | Value                                                     |
| -------------------- | --------------------------------------------------------- |
| Privacy policy URL   | `https://qroove.sataklela.com/privacy#instagram`          |
| Terms of Service URL | `https://qroove.sataklela.com/terms`                      |
| Data deletion URL    | `https://qroove.sataklela.com/privacy#instagram-deletion` |
| App domain           | `qroove.sataklela.com`                                    |
| Category             | Entertainment                                             |
| Icon                 | `apps/web/public/icons/icon-512.png`                      |
| Contact email        | the owner's address (already set)                         |

## Use-case description (paste)

> Qroove is a free, open-source song-request queue for dance socials (salsa, bachata, West Coast Swing), made by
> Sataklela OÜ. Our Instagram account @qroove_official posts short pixel-art comics about the music at dance
> socials. Once a day, a scheduled job on our server looks at the top public posts under a small fixed list of
> dance hashtags (such as #salsasocial and #westcoastswing). When a post is about the music at a social, for example
> a DJ swamped with requests, we draw our own comic in reply and publish it on @qroove_official only. The comic
> credits the original account by username, with a link to their post. We never copy anyone's photos or videos,
> never comment, like or message, and never post on any account but our own. We read only the username, caption,
> link, time, and like and comment counts. Post ids are kept for 90 days and credited usernames for 30 days. Anyone
> can opt out by email or Instagram message, and is never read again.

## Per-item notes (paste)

**Instagram Public Content Access:** We call `ig_hashtag_search` for about ten dance hashtags once a day, then
`/{hashtag-id}/top_media` (caption, permalink, timestamp, like_count, comments_count, media_type). Without it we
cannot find posts to reply to. Our replies are original comics on our own account that credit the author.

**instagram_basic:** We read the fields above for hashtag media, and our own account's profile, so that the comic
can credit the right username and link.

## Screencast script (under 3 minutes, no sound needed, captions in English)

1. The privacy page, scrolled to "Instagram": what is read, kept and how to opt out.
2. The server log of a daily run: hashtags read, one post judged as fitting, the comic queued. Usernames from
   real accounts blurred, apart from our own.
3. The three rendered frames and the caption with the credit line.
4. The comic published on @qroove_official in Instagram, showing the credit and link.
5. The opt-out list in `apps/social/data/sources.json`.

Until access is granted the run cannot read hashtags, so record steps 2–4 with the dry run
(`npx tsx scripts/dry-run.ts out/dry`), which uses a sample post, and say so in a caption.

## Data-handling answers

| Question                         | Answer                                                                                                |
| -------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Data processors                  | Anthropic (API; captions and usernames, to judge fit and write the comic). Hosting is our own server. |
| Data controller                  | Sataklela OÜ, Estonia.                                                                                |
| Requests from public authorities | None received; policy is to answer only legally valid requests and to challenge overbroad ones.       |
| Retention                        | Post ids 90 days, credited usernames 30 days, nothing else kept (`apps/social/src/store.ts` `prune`). |
