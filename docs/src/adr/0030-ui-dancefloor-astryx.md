# ADR 0030 — UI: Dancefloor × Astryx

**Status:** accepted · **Date:** 2026-12-07

## Context

UnTXT's app was redesigned on **EDGE × Astryx**: one primary per screen, secondary things in
bottom sheets, the right edge active, no box in a box, one "witness" mark, icons named on long
press. The owner asked for Qroove's next UI overhaul on the same rules, keeping Qroove's theme
("Dancefloor": the Q's gold, display type for songs, genre colours), with free choice of fonts.

Qroove's screens had grown: two header controls (theme toggle + menu), a second brand badge,
boxed queues inside cards, long Title Case buttons ("Pause At End of Current Song"), explanations
as paragraphs, and several gold elements competing on one screen.

## Decision

- Adopt Astryx's **system, not its runtime**: Astryx token names and scales in plain CSS
  (`tokens.css`), component anatomy in `astryx.css`, loaded after `base.css`, whose old variable
  names now point at the tokens. No new runtime dependency.
- **The Needle** replaces UnTXT's Witness: amber `#f5a524` marks only "now / here".
- **Night is the default**; daylight uses ink for the primary and keeps gold for the Needle.
- **Fonts:** Atkinson Hyperlegible Next (body) and Mono (codes, clocks) via `@fontsource-variable`
  (self-hosted, no third-party font requests); Bricolage Grotesque stays for display.
- **One header control** (Menu) opening a sheet; the theme switch moves into it.
- **Sheets close on Back** through one history entry per open sheet (`useBackCloses`).
- Rules, tokens, decision tree and deviations: [knowledge/ui-dancefloor-astryx](/knowledge/ui-dancefloor-astryx).

## Consequences

- Control names changed: *Pause after this song* (icon), *Resume*, the menu's *Light mode* / *Dark mode*.
  Unit and e2e tests and the player guide were updated.
- Two fonts are added to the bundle (about 50 KB of Latin woff2; other subsets load only when a page needs them).
- The Android app updates with the next web deploy (it loads the live site); no new APK is needed
  for the UI, though the store screenshots should be refreshed.
- Found on a real phone and fixed: Back left the page with a sheet open; the no-player card cut
  off its primary; the landscape player card hid *Start playing*; on TV a focused split-pill half
  covered its neighbour.
