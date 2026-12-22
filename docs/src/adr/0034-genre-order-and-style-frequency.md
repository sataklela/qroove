# ADR 0034 — Order of genres, and a frequency for every style

**Status:** accepted · **Date:** 2026-12-22 · Updates [0007](/adr/0007-genre-groups-and-ratios),
[0011](/adr/0011-per-segment-rules), [0012](/adr/0012-visual-timeline-and-drums),
[0025](/adr/0025-live-settings) and [0032](/adr/0032-segment-switchovers)

## Context

People testing the Android app wanted to put genres in their own order, separately for each part of the evening, and
to set how often each one plays. Salsa and non-Latin salsa shared one number, so they could not be told apart.

## Decision tree

1. **Does the order decide what plays?** Only between songs that arrived together, which are the house **starter
   songs**. They rotate in the organiser's order: after a style has played, the next one in the list is due.
   - A **guest request** still plays oldest first. Order never lets a new request pass an older one.
   - An **organiser's playlist** is first laid out in the order of the styles; once sorted by hand, that order wins.
2. **What has a frequency?** Every **style** has its own row and its own "songs in a row", 1 to 3. Salsa followed by
   non-Latin salsa is therefore a change.
   - The "no less than 1 part in 10" floor is gone: with ten styles, setting one of them to 2 would break it. The
     limit of 3 already stops one style taking over.
   - When all the styles of a part belong to **one genre**, they take turns but never hold the music back
     (`yieldCaps`), as in [ADR 0009](/adr/0009-single-genre-spacing).
3. **What still goes by genre?** Radio fallback and "every genre needs a playlist song".
4. **Which part does a change belong to?** The one chosen on the tabs. The live settings send `part`; without it (an
   app left open from before) every part changes, as it used to.

## Data

`RulesSnapshot` **version 4**: `runCaps` is keyed by style, and the order of `enabledStyles` has meaning, so it counts
in `rulesHash`. A version 3 event keeps running by genre; the first change to its settings converts it
(`perStyleRules`), each style taking its genre's number. `seedsTied` on the event marks songs that are house starters.

**Rolling back:** a server from before this change cannot read a version 4 event. Events made in between must finish
first, or be abandoned.

## Interface

- **Part tabs** are joined to the panel with the genres, like a browser's. Parts not chosen are dimmed on the bar.
- **Rows:** drag by the grip; buttons for keyboard, remote and screen reader. The number is a wheel on its side.
- **On the bar:** hold a colour for a quarter of a second, then drag it up or down. A quicker swipe scrolls the page.
- **While the event runs** the rows are in a sheet, because the settings must fit the page without scrolling. That
  makes switching a genre on one tap longer than before.
