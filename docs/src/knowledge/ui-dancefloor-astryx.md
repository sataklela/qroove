# UI: Dancefloor × Astryx (design system and decision tree)

Qroove's interface follows the rules UnTXT set out in **EDGE × Astryx** (UnTXT repo,
`docs/android/edge-astryx.md`), re-expressed in Qroove's own theme. Decision record: [ADR 0030](/adr/0030-ui-dancefloor-astryx).
This page is the reusable part: the rules, the tokens, and the tree to follow when a screen changes or a new one is added.

## What was taken from Astryx, and what was not

Astryx's **system** (token names, spacing, radius, motion, sheet anatomy, Lucide icons at 1.75
stroke), not its runtime. There is no official React package; tokens and anatomy are plain CSS
(`apps/web/src/shared/styles/tokens.css`, `astryx.css`). Qroove is React, so the runtime could be
adopted later without changing a token name.

Unlike UnTXT, site and app are **one codebase** (ADR 0029): nothing is scoped to the app. Every
rule applies on phone, desktop and TV.

## The rules

| Rule                                             | In Qroove                                                                                                                                                                                                     |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One primary per screen                           | Landing: _Quick Create event_. Console: _Start playing_ / _Resume_ / _Mark started_. Guest: _Add a song_. Planner: _Create event_. Every other control is ghost, tonal or an icon.                            |
| Concealment                                      | Secondary things live in sheets that rise from the bottom edge (`shared/Sheet.tsx`): the menu, Add a song, the genres of a running event. At most ¾ of the screen, scrim behind, close button always in view. |
| Back closes a sheet                              | Android Back / browser back closes the open sheet, never the page (`useBackCloses`). Escape, the scrim, ✕ and dragging the handle down close it too (iPhone has no Back key).                                 |
| The right edge is active                         | Scan QR at the end of the code; pause at the end of the Next line; remove ✕ at the end of each row; the ways to find a player at the end of _Mark started_.                                                   |
| Continuation: no box in a box                    | The queue is one flat list with hairline dividers; the Next line sits on the floor, not in a second card.                                                                                                     |
| The Witness → **the Needle**                     | One amber mark per screen meaning "now / here": the next code box, the song's progress bar, your own songs' edge, the current page dot. Amber is never decoration elsewhere (planner wheel bands are ink).    |
| Icons first, names on long press                 | Icon-only controls carry `aria-label`; a long press shows the name for 2 s (`shared/names.ts`, coarse pointers only; `title` on hover).                                                                       |
| Words only for law, errors and the primary label | Explanations move behind an (i) (`InfoTip`). Legal links stay as words.                                                                                                                                       |
| 48px targets                                     | `--size-target: 48px` on every control.                                                                                                                                                                       |
| Motion                                           | 175ms fast, 410ms medium, `cubic-bezier(.24,1,.4,1)`; reduced motion: opacity only, ≤ 200ms. Sheets rise without fading, so their text is at full contrast from the first frame (axe runs mid-animation).     |

## Ordering and parts (ADR 0034)

- **Reorder:** a grip on the row, dragged at once; the same drag on a colour of the timeline after a 250 ms hold, so a
  swipe still scrolls. Always with up and down buttons for keyboard, remote and screen reader.
- **Parts of the evening** are tabs joined to their panel; what is not chosen is dimmed, not hidden.
- **A number in a row** is a wheel on its side (`WheelPicker horizontal`), never a second kind of control.
- **Patterns** tell the styles of one genre apart (`patternOf`); a colour alone never does.

## Tokens (`tokens.css`)

- **Night is the default** (Qroove runs in dark rooms): floor `#0f0d14`, surface `#17141e`, card `#201c2a`,
  text `#f7f2e8` (17:1), secondary `#ada6bd` (8:1). Accent = the Q's gold `#f5a524` (on-accent 8.9:1).
- **Daylight** (`[data-theme='light']`): paper `#f7f2e8`, text and the filled button are ink `#17141f` (16:1);
  gold stays only as the Needle; gold that carries meaning darkens to `#8f5800` (5.3:1).
- **Type:** Bricolage Grotesque (display: song titles, headings), Atkinson Hyperlegible Next (body),
  Atkinson Hyperlegible Mono (room codes, clocks, quotas: every 0/O and 1/I told apart).
- Spacing 4px scale; radius 8 / 12 / 16 / 28 / full. Genre colours are unchanged and always paired with a word.
- Old names in `base.css` (`--bg`, `--accent`, `--surface-1`…) point at these tokens; never hard-code a value a token names.

## Decision tree: changing a screen or adding one

1. **What is the one thing this screen is for?** That is its only `btn primary`. If two things compete, one becomes an icon on the right edge or moves into a sheet.
2. **Is anything else needed on every visit?** No → conceal it (a sheet, `<details>` "More", or an (i)). Yes → keep it, as an icon if a familiar Lucide icon exists, else as a ghost button.
3. **Does a control lack visible words?** Give it `aria-label` (and `title`). Long press then names it for free; check the name does not contain the primary's label (the TV e2e test reads names).
4. **Is something inside a card inside a card?** Flatten it: hairline dividers on the floor.
5. **Is there amber on screen that does not mean "now / here"?** Make it ink or secondary text. One Needle.
6. **Does it open over the page?** Use `Sheet`, or call `useBackCloses(onClose)` in a custom overlay, so Back closes it.
7. **Can it scroll out of sight?** A primary inside a scrolling card must stay visible (`position: sticky` at the card's bottom edge).
8. **TV (WebView 90 on the CI emulator):** no `:has()` for anything that matters (Chrome 105+); flat buttons are checked by colour, not gradient. Focused buttons grow 4%; do not let that make neighbours overlap (split pills turn it off), or the remote's spatial navigation skips them.
9. **Check:** dark + light, 412×915 portrait, 915×412 landscape, 320×568, 130% text, 960×540 TV; axe contrast (`tests/e2e/theme.spec.ts`); a real phone for Back and long press.

## Deviations from UnTXT's EDGE × Astryx

| UnTXT                         | Qroove                                | Why                                                           |
| ----------------------------- | ------------------------------------- | ------------------------------------------------------------- |
| App-only scope (`.app` class) | Site and app together                 | One codebase (ADR 0029)                                       |
| Witness                       | Needle (amber)                        | Qroove's own "now" mark: the record needle                    |
| Legal in the menu, no footer  | Thin footer naming Sataklela OÜ stays | Standing rule: the footer entity is on every page             |
| Light default                 | Night default                         | Used in dark rooms                                            |
| Native QA in the app build    | QA in phone Chrome over Tailscale     | Same pages; a Gradle build OOMs the VPS (no APK builds there) |

## Words that remain on purpose

_Quick Create event_, _Start playing_, _Resume_, _Mark started_, _Add a song_, _Create event_, _Skip_ (asks twice),
genre names, error messages, legal links, the room code.
