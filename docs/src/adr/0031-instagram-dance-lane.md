# ADR 0031 — Instagram lane: qroovy comics

**Status:** accepted · **Date:** 2026-12-11

## Context

The owner asked for a system like UnTXT's news lane to keep `@qroove_official` active, with posts
about dance socials taken from Instagram accounts instead of the Guardian, reposted with credit,
with `#qroove` as the main hashtag. Two parts of the request could not be done as asked:

- **Reposting someone's photo or video** needs their permission. A tag credits them but is not a
  licence (UnTXT could use Guardian material only because it had one, D-0016).
- **Commenting "solution: @qroove_official?" under other people's posts** is unsolicited promotion
  that Instagram treats as spam, and its API cannot comment on other accounts' posts, so it would
  mean bot-driving a browser and risking the account.

The owner chose own-made cards in the EDGE paradigm, in Qroove's theme, starring the logo's mascot
(qroovy), and to skip the comments.

## Decision

- A new workspace, `apps/social`, run by cron on the VPS (scan 08:00 London, publish 09:00 Tue–Fri).
- Sources through the official Graph API only (Business Discovery, Hashtag Search, oEmbed for the
  author). A post whose author cannot be resolved is never used: no credit, no post.
- The model picks a gag and writes words for named slots; **code draws every pixel** (pixel-art
  qroovy, props, real QR code) on a world canvas whose seams are crossed by the joke's motion.
- Credit: "After a post by @handle" on the last frame and `Inspired by @handle: <link>` in the caption, both set by code.
- Gates: lint, render fit, a vision judge (drawing faults drop the post and are logged as code faults;
  word faults go back to the writer), and the UnTXT API voice gate (< 0.20, fails closed).
- State is a JSON file on the VPS; frames are served by the Qroove server at `/social-media/` from a
  mounted folder (`SOCIAL_MEDIA_DIR`), because Instagram fetches carousel images by URL.
- Off by default: `QROOVE_IG_SCAN`, `QROOVE_IG_PUBLISH`, `QROOVE_IG_ORIGINALS`.
- Trees A–F, L and M: [knowledge/instagram-dance-lane](/knowledge/instagram-dance-lane).

## Consequences

- No one's media is copied and no comments are posted anywhere, so the account carries no
  copyright or spam risk from the lane.
- Discovery needs a Facebook-Login token with Instagram Public Content Access (Meta app review);
  until then the lane can still post originals (`QROOVE_IG_ORIGINALS=1`).
- New gags are code (a function in `scenes.ts`); the vision judge keeps them honest.
