# Scheduler

`packages/scheduler` is a pure, dependency-free TypeScript package. It never reads the clock and never mutates its
inputs: the same input always produces the same output. The server feeds it the frozen rules, the committed
history and the waiting candidates; it answers "who is eligible", "what plays next" and "what will the queue look like".

## Rules

A request `t` of style `g` owned by participant `p` is **eligible** iff all of these hold (checked in this order, so the
reported reason is deterministic):

| Check               | Reason code        | Meaning                                                              |
| ------------------- | ------------------ | -------------------------------------------------------------------- |
| playable media      | `NOT_PLAYABLE`     | A playable source is available where required.                       |
| style enabled       | `STYLE_DISABLED`   | `g` is among the event's allowed styles.                             |
| unique recording    | `ALREADY_PLAYED`   | The canonical recording has not been started in this event.          |
| run cap             | `RUN_CAP`          | If `g` is the last style, the current run is strictly below its cap. |
| fits before the end | `WOULD_EXCEED_END` | Only when a concrete end time is set: the song must finish in time.  |

A "style" is the event's own style from rules version 4 on, and its genre in older events. When a part holds only
styles of one genre (`yieldCaps`), the run cap makes them take turns but gives way if nothing else can play.

Unknown run caps fall back to 1. A song with unknown duration is assumed to last 4 minutes and flagged **uncertain**.

## History

`HistoryState` is `{ lastStyle, runLength, lastOwnerId, transitionCount, ownerLastPlayTransition, playedKeys }`.
`applyPlay` records a started song: a different style from `lastStyle` increments `transitionCount` once and resets
`runLength` to 1; the owner's `ownerLastPlayTransition` becomes the new `transitionCount`. An owner may return once
`transitionCount > ownerLastPlayTransition[owner]`. A song skipped after it started counts as played. Pauses and
breaks never touch history.

## Selection comparator

`selectNext` implements SPEC §3.7:

1. Keep only eligible candidates, grouped by style (a style at its run cap is already excluded).
2. For each style take its oldest eligible request (`acceptedSeq`, then `requestId`).
3. Pick the style whose oldest request is oldest overall. House starter songs arrived together (`tie`): between them the
   style now playing finishes its run, then the next one in the organiser's order is due, round and round
   ([ADR 0034](/adr/0034-genre-order-and-style-frequency)). Remaining ties prefer a style other than the last, then id.
4. Play that request.

It returns the pick, a human-readable `reason` (for example `Oldest eligible Bachata; Salsa at run cap 2/2`) and the
list of blocked requests with their reasons. With no pick, the reason is `NO_CANDIDATES` or
`ALL_BLOCKED_FAIRNESS: …` (for example "Waiting for a different genre. Add one to keep the music going").

## Projection

`projectQueue` repeatedly runs `selectNext` + `applyPlay` on a copy of the history, advancing a simulated clock by each
song's duration plus transition overhead, starting after the current song's remaining time. Breaks are windows: a song must end at or before the next break starts, and when nothing fits the clock resumes at the
break's end. With a concrete end time a song that cannot finish inside the music windows is reported as **overflow** (listed, greyed
out, never claimed unreachable — withdrawals, shorter songs or an extension can change that). Requests that are blocked
only by fairness are **waiting**, not overflow. The result carries `stoppedReason`: `EXHAUSTED`, `WAITING_FAIRNESS` or
`HORIZON` (default horizon: 50 songs). With no end time nothing is ever overflow.

## Worked example

A owns all the Salsa songs and B all the Bachata songs (cap 2 each):

| Step | Pick | Why                                                             |
| ---- | ---- | --------------------------------------------------------------- |
| 1    | A-S1 | Oldest eligible.                                                |
| 2    | B-B1 | A-S2 is blocked (same owner adjacent); B-B1 is oldest eligible. |
| 3    | A-S2 | A has seen a style transition since S1.                         |
| 4    | B-B2 | Same logic for B.                                               |

`A-S1, A-S2, B-B1, B-B2` is never produced, even though it respects the 2:2 style cap. If only one person owns every
remaining song, one plays and the queue shows "Waiting for a different genre. Add one to keep the music going".

## Invariants (property-tested)

For random queues (1–8 owners, 1–4 styles, caps 1–3, up to 60 requests, optional end time) the projection never:
exceeds a run cap; repeats a canonical recording; starts or ends a non-overflow song after the end time. It is also
deterministic. Who added a song plays no part ([ADR 0018](/adr/0018-genre-only-queue)), and an event with one genre has no
run cap. `pnpm test` runs 2,000 cases; `pnpm --filter @qroove/scheduler test:property` runs 100,000.

See [ADR 0004](/adr/0004-no-ageing-bonus) and [ADR 0005](/adr/0005-quota-counts-played).
