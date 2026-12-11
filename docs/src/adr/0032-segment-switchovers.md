# ADR 0032 — Switchovers replace scheduled breaks

**Status:** accepted · **Date:** 2026-12-11

## Context

Organisers split an evening into parts with different styles (say 20 minutes of salsa, then 20 of salsa
and bachata, then the rest), but the only way to split it was a break of 10 to 30 minutes, during which
the music stopped. Pilot feedback: nobody wants the music to stop; they want the parts. A real pause is
already there: Pause now, or Pause at the end of the song.

## Decision

- A **switchover** replaces the scheduled break: a point on the timeline with no length. Stored in the
  same `breaks` list with `durationSec: 0`, so the data model, the per-part rules and the API keep their shape.
- The server turns any break it is sent into a switchover (older clients may still send 10 minutes).
- At a switchover the music carries on: the song playing finishes, and the next song is chosen with the
  rules of the part it **starts** in. The scheduler no longer leaves room before a boundary; when nothing
  in the current part is allowed, the projection moves on to the next part.
- Each part is at least 10 minutes, on the 10-minute grid; at most 4 parts.
- The timeline draws a thin line, dragged to move; no end handle. Start/End break leave the console.
- Events created before this keep their real breaks and still run them.

## Consequences

- No silence is scheduled; parts change by themselves with nothing for the organiser to press.
- The Android app is a shell around the live site, so it gets this with the web deploy; the next AAB
  (0.5.4) carries the version bump.
