# Instagram dance lane: qroovy comics (decision trees)

**Built 2026-12-11.** Keeps `@qroove_official` active with pixel-art comic carousels about dance
socials, starring **qroovy**, the Q from the logo. Modelled on UnTXT's news lane
(UnTXT `marketing/social/news-carousel/`, trees A–L, EDGE), with Instagram dance accounts as the
source instead of the Guardian. Decision record: [ADR 0031](/adr/0031-instagram-dance-lane).
Operations: [runbook](/runbook/instagram-lane). Code: `apps/social`.

## What the owner decided (2026-12-11)

| Question                         | Decision                                                                                                                                                                                                                                |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source                           | Instagram accounts and hashtags about dance socials, not a newspaper.                                                                                                                                                                   |
| Styles                           | Rumba, merengue, reggaeton, mambo, salsa, bachata, cha-cha, tango, swing (lindy hop, west coast swing, ceroc). **Salsa, west coast swing and bachata first.**                                                                           |
| Theme                            | The problem Qroove addresses: fairness of the music at a social (styles taking turns, nobody hogging the queue, the DJ swamped with requests).                                                                                          |
| Repost their media?              | **No. Own cards** in the EDGE paradigm, in Qroove's theme, with qroovy. A tag is credit, not a licence, so we never copy someone's photo or video. We respond to their post in our own drawing and words, and credit them.              |
| Credit                           | Tag the original account on the last frame and in the caption, with a link to their post.                                                                                                                                               |
| Hashtags                         | Needed; **#qroove** first, always.                                                                                                                                                                                                      |
| Comments on other people's posts | **Skipped.** Dropping "solution: @qroove_official?" under other posts is what Instagram treats as spam (and its API cannot comment on other accounts' posts, so it would mean bot-driving a browser). The lane never comments anywhere. |

## A. Where do posts come from?

```
Daily scan (08:00 London)
├─ Seed accounts (data/sources.json "accounts") ──► Business Discovery: recent posts WITH the handle
├─ Hashtags (data/sources.json "hashtags") ──────► Hashtag Search, top media (no handle in the answer)
│     └─ resolve the author with oEmbed
│           ├─ resolved ───────────────────────────► candidate
│           └─ not resolved ───────────────────────► DROP (no credit, no post)
├─ Account in "optOut" ────────────────────────────► never read, never credited
└─ Nothing at all, and QROOVE_IG_ORIGINALS=1 ──────► an original comic (no source, no credit)
```

- Official Graph API only. No scraping, no logged-in browser.
- Instagram allows 30 unique hashtags in 7 days; the list has 10.
- Seed accounts start empty on purpose: add real accounts you know (studios, socials, festivals, DJs).
  A handle that is not a business or creator account cannot be read and is logged, not fatal.

## B. Is it on theme? (pure, `fit.ts`)

```
Candidate
├─ already seen ───────────────────────────────► DROP
├─ minors, politics, gambling, crypto, adult ──► DROP (off limits, whatever the fit)
├─ older than 21 days ─────────────────────────► DROP
├─ no covered style named ─────────────────────► DROP
├─ not about a social, a DJ, requests, a queue,
│   a party or a festival ─────────────────────► DROP
├─ same account credited in the last 30 days ──► DROP (spread the credit)
└─ else ───────────────────────────────────────► weight = style weight (salsa/WCS/bachata 3, others 1)
                                                   × (1 + log10(1 + likes + 3 × comments))
```

## C. Does the comic have something to say back? (`judge`, cheap model)

```
Top 6 by weight, in order
├─ not safe (a named private person's misfortune, minors, tragedy, politics, mocks anyone) ──► next
├─ fit < 0.6 (1 = about the exact problem; 0.5 = a social where the music is a talking point) ► next
└─ fit ≥ 0.6 ──► pick a gag (tree M) and an angle: one sentence of what the comic says back
```

At most one post a day, so the first that passes is used.

## D. What may the words say? (`write.ts`, `caption.ts`)

- The model writes **words only**, for named slots. Code draws every pixel and places every word.
- Our commentary in our voice. **Never quote the source post.** Never copy its media.
- Voice: a friendly regular at the social, dry and warm, British English. No hype words, no
  rhetorical triplets, no dashes, no emoji, no calls to action, never "link in bio", never ask anyone to
  like, follow or upvote.
- Caption: 2–4 sentences, under 70 words; **code** adds `Inspired by @handle: <link>` and the hashtags
  (`#qroove` first, then the styles, then `#socialdance #dancesocial`, 8 at most).
- **Voice gate:** the caption prose is scored by the UnTXT API's full Analysis and must be **below
  0.20**, as UnTXT's own news captions are. No score (API down, no key) means no post.

## L. Is it good enough to post? (render + judges)

```
Words ──► lint (length, forbidden words, dashes, no hashtags/handles/links in prose)
      ──► render (each slot within its line limit and its frame)
      ──► vision judge (strongest model, sees all frames)
            ├─ "drawing" problems (overlap, cut off, pointer aimed at nothing) ──► DROP and log:
            │       these are code faults in scenes.ts; the writer cannot fix them
            ├─ "words" problems ──► back to the writer with every point (3 tries in all)
            └─ pass ──► voice gate ──► queue
```

The judge is told the frames are one continuous canvas (a thing crossing a seam is deliberate),
that the credit is a real account and that the QR code is real.

## F. When does it go out?

- Feed posts **Tuesday to Friday at 09:00 London, Saturday at 17:30, Sunday at 13:00**. At most one a
  day. **Weekends are active** (owner, 2026-12-12): Qroove is used at weekend dances. The weekend times
  follow UK social dancers (owner, 2026-12-15): Saturday as they get ready for the night's social,
  Sunday as they recover from it.
  This departs from the org default (UnTXT's Tue–Fri, where Saturday reach was lowest); Monday stays off.
- A post more than 12 hours past its slot is **held**, not posted late.
- A publish whose answer is lost is **check-instagram**: it may be live, so it is never retried blind.

## EDGE, in Qroove's theme

Qroove's interface already re-expresses EDGE × Astryx ([Dancefloor × Astryx](/knowledge/ui-dancefloor-astryx));
the lane follows the same mapping on Instagram.

| EDGE rule (UnTXT)                    | In the Qroove lane                                                                                                                                                         |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nothing drawn by a model             | Qroovy and every prop are pixel art drawn by code (`apps/social/src/mascot`). No AI imagery, no stock.                                                                     |
| The world canvas                     | N × 1080 wide, 1350 high, sliced into frames. Arms, queues and tapping hands cross the seams and are pixel-continuous by construction. State layers change one frame only. |
| Frame 1 works with no context        | An unresolved moment: eight arms, a mid-dance tap, a queue of one style.                                                                                                   |
| The last frame resolves and re-reads | The queue takes turns; qroovy dances.                                                                                                                                      |
| The Witness                          | **The Needle**: Qroove's one gold mark (`#f5a524`) meaning "now / here", the needle beside the next song in the queue, as in the app. Gold is never decoration elsewhere.  |
| The Inversion                        | Night ground (`#0f0d14`, Qroove runs in dark rooms); switching to daylight paper (`#f7f2e8`) on the resolution frame is itself an event (octo-dj).                         |
| Type                                 | Bricolage Grotesque (display), Atkinson Hyperlegible Next (body, credit, never below 30 px), Atkinson Hyperlegible Mono (style names on cards). Embedded; nothing fetched. |
| No logo stamp, no arrows, no "swipe" | Same. Qroovy is the brand; the account name sits above every post.                                                                                                         |
| Credit placed by code                | "After a post by @handle" on the last frame, 30 px, bottom-left; never the model.                                                                                          |
| Genre colours                        | The app's (`GENRE_COLOURS`): salsa red, bachata blue, cha-cha amber, swing teal; always with the style's name.                                                             |

## M. Designing qroovy and the gags (the creative tree)

Qroovy is the logo come alive: a ring of toasted dough (the Q), a rasta-striped rim on the left,
headphones, sprinkle crumbs, and the Q's tail, which in the logo is an arm on the deck.

![qroovy's ten faces](/knowledge/qroovy-faces.png)

```
A new gag
├─ Does it show the problem Qroove addresses (fairness, requests, hogging, the DJ never dancing)? ─ no ─► not a gag
├─ Can frame 1 be read with no words at all? ──────────────────────────────────────── no ─► redraw
├─ Is the joke on the situation, never on a dancer, a style or a body? ───────────── no ─► redraw
│     (qroovy is the one who suffers: sweats, cries, gets spun, grows eight arms)
├─ Does something cross a seam as the joke's motion (arms, a tap, a queue, a partner flying)? ─ no ─► add one
├─ Does the last frame resolve with the product's actual behaviour (styles in turn,
│   guests add from their phones), never a promise it does not keep? ───────────────── no ─► rewrite
└─ Exaggeration level: one impossible thing per gag (eight arms; a partner leaving the frame) ► keep it to one
```

**Expression grammar.** Faces are data (`qroovy.ts`): cool (the logo's shades), happy, tongue (effort,
mischief), sweat (+ drops), shock, dizzy, love (heart eyes, blush), sleepy, smug, cry. Arms are
any number, from six attachment points, with optional elbows and open/fist/point hands. Legs: stand,
step, kick, tiptoe, splits. Face changes carry the story: _love → shock → (gone) → happy_.

**The cast.** Qroovy; the dance partner (a pixel dancer whose dress is the source post's first
style colour); the asker (only ever a hand and a phone, never a face: the joke is the tap, not the
person); song cards in genre colours; decks; vinyl; a real QR code to the Qroove site.

**Built gags (v1).**

| Gag            | Frames | Beat                                                                                                                    |
| -------------- | ------ | ----------------------------------------------------------------------------------------------------------------------- |
| `octo-dj`      | 3      | Qroovy, tongue out and sweating, octopus-hands five decks while phones shout requests; daylight: the queue takes them.  |
| `shoulder-tap` | 4      | Mid-dance in love; a hand reaches across the seam and taps; the partner spins off the bottom of the frame; dance again. |
| `hog`          | 3      | One phone floods the queue with one style, card after card across two frames, qroovy crushed under; then turns.         |

![octo-dj, as composed in the first dry run](/knowledge/qroovy-octo-dj.jpg)

**Backlog of gags** (whimsy encouraged; build one by adding a function in `scenes.ts` and a row here):

- `two-am`: sleepy qroovy, headphones round the neck, the same song request for the fourth time.
- `rotation-wheel`: qroovy spins a vinyl wheel of style colours, gets dizzy, lands on the next style.
- `conga`: a conga line of song cards marching across all frames; one tries to cut in and is sent to the back.
- `spin-out`: qroovy and partner spin so fast they become a pixel blur crossing the seam.
- `request-tower`: paper requests stacked on the booth until the tower leans across the seam and falls.
- `wcs-slot`: west coast swing's slot as a lane; a bachata card wanders in; the queue steers it to its turn.
- `ceroc-and-lindy`: two queues of swing cards dancing together.

**Variety guard.** A gag used in the last two posts is not used again (tree C swaps it).

## Where things live

| What                 | Where                                                                                                     |
| -------------------- | --------------------------------------------------------------------------------------------------------- |
| Code                 | `apps/social` (`src/mascot`, `src/edge`, `src/compose`, `src/source`, `src/publish`, `scripts`)           |
| Sources and opt-outs | `apps/social/data/sources.json`                                                                           |
| State, queue, frames | VPS `/srv/qroove/social` (`state.json`, `media/`), frames served at `/social-media/` by the Qroove server |
| Tokens and keys      | VPS `/srv/qroove/secrets/social.env` (mode 600); names in the [runbook](/runbook/instagram-lane)          |
