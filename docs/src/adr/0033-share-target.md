# ADR 0033 — Share to Qroove from other apps (Android share sheet)

**Status:** accepted, released in 0.5.5 · **Date:** 2026-12-21

## Context

People find music in Spotify, YouTube or Apple Music and then have to copy the link, open Qroove
and paste it. Organisers asked for Qroove to appear in Android's share sheet, as WhatsApp or a
browser do, so a shared song or playlist goes straight into a new event (organiser) or into their
requests for the event they are in (guest).

## Decision

- **Android app:** `MainActivity` accepts `ACTION_SEND` `text/plain` (every music app shares its link
  as text; a filter by app is not possible). The activity turns the share into a
  `https://qroove.sataklela.com/share#t=<text>` VIEW intent before Capacitor sees it, so it takes the
  same path as room links (`appUrlOpen` → `native.ts`). The shared text is in the **fragment**, so it
  never reaches the server or its logs.
- **Installed web app:** the PWA manifest has a `share_target` (`GET /share`, `title`/`text`/`url`).
  The page reads the query once and removes it from the address bar.
- **`/share` page:** takes the first link in the text and accepts only Spotify, YouTube (Music) and
  Apple Music hosts. It offers two things:
  - **Add to my requests** for each event this device joined as a guest in the last 18 hours that
    is still open (`qroove:recent-events` in localStorage, written by the event page; checked
    against `/api/events/:slug/public`). The event page opens _Add a song_ with the link loaded;
    the guest still taps the genre, because adding is per genre (ADR 0018).
  - **Start a new event with it:** the person picks the style the music is for; the planner opens
    with that style alone and the link already in its playlist field (ADR 0014/0016). More styles
    can be added there.
- The link is handed from `/share` to the next page in `sessionStorage` (`qroove:shared`), so it
  never appears in a URL, and is forgotten once used.

## Consequences

- Needs a new app build (the intent filter is native); everything else ships with the site.
- In Spotify, Qroove is listed under the system share sheet ("More…"), not in Spotify's own short
  row of apps; that row is Spotify's choice.
- Right after an app update the WebView can serve the cached previous site once, so the first share
  may land on the home page (seen in device QA, 2026-12-21); opening the app once fixes it.
- Short `spotify.link` URLs are still refused (they need a redirect, see `parseLink`); the add
  sheet says so.
