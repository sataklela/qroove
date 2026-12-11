# ADR 0027 — Starter songs, and guest requests first

**Status:** accepted · **Date:** 2026-11-11

## Context

A one-tap event starts with an empty queue. The organiser wants about ten Salsa and ten Bachata songs ready so music can begin at once, with guests' requests moving ahead of them automatically as they arrive.

## Decision

- **House playlists.** `STARTER_PLAYLISTS` in `packages/config/src/starter.ts` holds one public playlist link per genre (overridable with `STARTER_PLAYLIST_SALSA` / `STARTER_PLAYLIST_BACHATA` on the server). `POST /api/events` with `starter: true` reads them through the ordinary playlist importer, picks `STARTER_PER_GENRE` (10) at random from each, and queues them genre by genre. The lists are cached in memory for six hours and the last good copy is used if a later read fails. If a playlist cannot be read, or no link is set, the event is created with fewer or no starter songs; creation never fails for this reason.
- **Every event (2026-11-30).** Starter songs are added to custom events too, not only one-tap ones: `starter` defaults to on and `starter: false` opts out. The styles of all segments count, so each genre the event plays gets its house playlist's songs; a genre without a house playlist adds none (Other got one the same day). An event created with its own `songs` gets no starter songs.
- **Curated fallbacks (2026-11-30).** `CURATED_FALLBACKS` in `packages/config/src/starter.ts` lists playlists credited to a person (first: JBN, Bachata). Every event that plays the style gets up to `CURATED_MAX_SONGS` (60) of them, shuffled, owned by a synthetic participant `curator-<id>` whose nickname is the curator, so the queue shows "JBN" rather than "Starter". They are not cut to the planned time and always rank after guests and starters (scheduler priority 2). Guests can take one over like a starter song.
- Starter songs are ordinary pre-loaded requests owned by the existing system participant (`system-seed`), like carry-over songs.
- **Guests first** (`EventDoc.guestsFirst`, on unless switched off). The scheduler's `Candidate` gains an optional `priority`; pre-loaded songs get 1. Within a genre's turn the lowest priority wins, then age. Genre rotation and run caps are untouched, so a starter song still plays when it is the only song that may play. Because the queue is re-projected on every change, a new request moves ahead of the waiting starter songs at once.
- **Takeover.** A guest who asks for a song that is waiting as a starter song is not refused as a duplicate: the song becomes theirs (it counts toward their songs and they can withdraw it). A starter song that is already reserved or playing cannot be taken over.

## Consequences

- The song that is already reserved as next is not displaced by a new request; the request plays right after, subject to the genre rotation.
- With guests first switched off, pre-loaded songs and requests play strictly in order of arrival, as before.
- The house playlists are scraped public pages (see [ADR 0016](/adr/0016-sortable-playlist-import)), so they can break when those sites change.

## Addendum 2026-12-10 (0.5.1)

- Salsa's house list is a new core salsa playlist (`SALSA_CORE_URL`). A saved copy of its songs (titles, artists,
  lengths, Spotify links) lives in `packages/config/src/starterBackups.ts`. It is used only when the list has never
  been read on this server and cannot be read now.
- UNO Salsa, the previous house list, is a curated fallback credited to **RXH**, like JBN's bachata list.
- `STARTER_ONLY_WITHOUT`: a style's house lists can be limited to events where another style is off. Salsa 100 BPM
  starts _Non-Latin salsa-compatible_ only when Salsa itself is not selected.
- Swing's three dances (Ceroc, Lindy Hop, West Coast Swing) each have a house list.

**Addendum 2026-12-11 (0.5.2).** A style's house lists are in priority order: the first list of each enabled style
is used first, and a later list only tops up when the earlier ones run short. Salsa's lists are the core salsa
playlist, then Salsa 120 BPM (`4wWhwtnZIPIcxAifhXU0cI`).
