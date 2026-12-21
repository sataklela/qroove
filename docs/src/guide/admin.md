# Organiser guide

You run an event from your phone. There is no account: control belongs to the browser that created the event (or that took it over by a handover).

## Start an event: one tap

On the home page, tap **Host an event**. That is all: you land on the organiser page with the event already
running, on the defaults. On an Android TV or projector, press **OK** on the remote: the button is already
selected (see [Which device should play](/guide/player#which-device-should-play)).

| Setting          | Default                                                        |
| ---------------- | -------------------------------------------------------------- |
| Event time       | 2 hours                                                        |
| Genres           | Salsa and Bachata (with their non-Latin-compatible styles)     |
| Songs in a row   | 1 per genre, so Salsa and Bachata alternate                    |
| Songs per person | 20                                                             |
| Starter songs    | about 10 Salsa and 10 Bachata from the house playlists, if set |

Every one of these can be changed while the music plays (see _More_ below). The event has no name: it is known by
its **room code** (`ABC-123`), which stays in the top bar of the organiser page so you can read it out at any time.

**Starter songs** come from two public playlists set by whoever runs the site ([ADR 0027](/adr/0027-starter-songs-guests-first)).
Guests' requests play before them automatically, as they arrive, within each genre's turn; starter songs fill the
gaps. Every new event gets them, one-tap or custom, for each genre it plays (only the genres you chose). If no house playlist is set, the event starts empty and the radio fallback covers the silence.

## Plan in detail (optional)

For an evening in parts (say salsa first, then salsa and bachata), ratios, or your own playlists, use the small
**Plan in detail** link under the button (`/new`). Everything is set by spinning drums, tapping swatches and looking
at one bar.

- **Three drums in a row:** _Total duration_ (0:15, 0:30, 0:45, 1:00, 1:30, 2:00, 2:30, 3:00, 3:30, 4:00, then whole
  hours to 8:00; starts at 2:00), _Songs in a row_ and _Songs per person_. The clock starts when you open the organiser page: the event starts by itself (the **Start event** button is only there if that failed). Pause is there if you want it.
- **Synced parameters:** while the switch at the top is on, choosing a new total duration also sets songs per person to
  5 for every 15 minutes (never below 5, never above 50 or the most the event may hold). Switch it off to set the two
  independently. Switching it back on changes nothing by itself; the next duration change recalculates.
- **Genres:** one card each for Salsa, Bachata and Cha-cha, with its _non-Latin-compatible_ version as a separate switch
  underneath, and _Other (Musicality Exercise)_ on its own. Salsa, bachata and their non-Latin styles start selected;
  cha-cha is an extra. **Swing** has its own card with three dances, each a switch: _Ceroc_, _Lindy Hop_ and
  _West Coast Swing_ (shown as _WCS_ on small screens). Colours: red salsa, blue bachata, amber cha-cha, purple Other,
  green swing; non-Latin styles are striped. A style and its non-Latin version count as one genre, as do the three
  swing dances (Ceroc then Lindy Hop is not a change), and each switch is independent of its parent. Each swing dance
  starts with songs from its own house playlist.
- **Visual event progression:** above the bar, a ratio badge, an approximate song count and the rotation drawn
  song by song from the same scheduler the queue uses, with a legend and the same sequence written out ("The rotation as
  text"). The count is a rough guide (one song every 3.5 to 5 minutes of music); the real number depends on what people add.
- **The bar:** the whole evening, always as wide as the screen, with the minutes written above every part.
  **Press and hold a part** to split it with a **switchover** in the middle (a thin line, on the 10-minute grid).
  **Drag the line** to move it; tap it and press ✕ to remove it. At most 4 parts, each at least 10 minutes.
- **Parts of the evening:** a switchover is not a break: **the music never stops**. The song playing when the
  switchover comes finishes, and the next one follows the next part's styles and ratio. For a pause, use **Pause**
  (now, or at the end of the song). **Tap a part** of the bar to give it its own styles and numbers; new parts start
  as copies of the one they came from. A song waits for a part that allows its style.
- **Songs in a row** is 1 to 3 (default 1, applied to every genre), and songs per person defaults to 20, in steps of 5, up to 5 for each 15 planned minutes. Under the ratio
  summary you can give each genre its own number; the default is an equal split, and no genre may get less than 1
  part in 10 of the total.
- **Playlists (optional, ♫ +):** paste one link per style from Spotify, YouTube Music, YouTube or Apple Music. The
  songs load into **one list**, mixed so no playlist sits behind another, and you sort it exactly like a guest does:
  drag by the grip, swipe left to remove, swipe right to send a song to the top. Only what fits in the planned time
  minus one minute can be queued (the minutes used are shown); the rest is greyed out below a dashed line and is not
  added. If you add any songs, every genre in the event needs at least one of them: a salsa song or a non-Latin
  salsa song both count for salsa. These are public web pages, so the import is best effort and long playlists are
  cut short.

### Start from a shared playlist

On Android, share a playlist from Spotify, YouTube or Apple Music and pick **Qroove** (in Spotify, under
**More…**), then **Start a new event with it** and the style it is for. The planner opens with that style and the
playlist already loaded; add more styles or links before **Create event**. **Create event** waits until every pasted
link has loaded, and says so if one cannot be read, so the event always starts with your songs, not the house list.

## After you create it

Pressing **Create event** takes you straight to the organiser page: this browser is signed in automatically and the
secret never appears on screen. There is no link or recovery code to save. The catch is that control belongs to
this browser: if you clear its data or switch phones, you cannot get back in on your own. To change devices on
purpose, use **Hand over** (below) before you leave.

## Run the event

![The organiser page](/screens/admin-dashboard.png){width=280}

- **The event starts by itself** when you open the organiser page. Time, genres, songs in a row and songs per person
  can still be changed afterwards, under More.
- **Playback:** what is playing, what is next, the style run, and why the queue is waiting if it is. **Pause**
  keeps the next song reserved; **Resume** carries on. **Skip** (with confirmation) ends the current song; it still
  counts as played for fairness and for its owner's quota.
  The organiser page is one screen with three pages you **swipe between sideways** (the dots at the bottom show where
  you are and also work as buttons). Only the queue list scrolls up and down.

- **Playing (first page):** now playing, next, the genre run, why the queue is waiting, and the controls: **Start**,
  **Pause** and **Resume** (icons), **Skip** (two taps; it still counts as played). Parts change over by themselves; nothing to press. Under them is the queue on its own blue-grey background: only what is still to come, in the
  order it will play, each with the guest's codename (or _Starter_). **Swipe a song to the left** to remove it, or
  tap **✕** and then **Remove**; that frees the guest's slot. A song marked _Possible duplicate_ is held until you
  choose **Distinct** or **Reject**.
- **Invite (swipe left):** the permanent room code as two triplets (`ABC-123`) for reading out or typing, and a QR
  code as a non-verbal backup. Both open the same page.
- **More (swipe again):** **Settings** is open already: three drums (_Event time_, _Songs in a row_, _Songs per
  person_), one switch per genre, and _Guest requests play before starter songs_. Each control saves itself the
  moment you change it; there is no Save button. Switching a genre off keeps its songs waiting, and a shorter time
  may lower the songs-per-person ceiling (5 for every 15 minutes). **Sound** has the sound check, local files and
  the radio switch. **Hand over** and **End the event** are beside them.

![Settings on the organiser's More page](/screens/admin-settings.png){width=280}

## Phone, laptop or big screen

The organiser screen arranges itself for the device:

| Device                                       | What you see                                                                                                                                                              |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phone, or a tablet held upright              | Swipe between **Playing**, **Invite** (QR) and **More** (settings, sound, hand over, end).                                                                                |
| Tablet in landscape, laptop, desktop monitor | The queue on the left; the QR to join on the right, with the controls under it. Nothing to swipe.                                                                         |
| TV, projector, or a screen 1920 px or wider  | Everything on one screen: song and player, queue, and every control open. The QR is a small, softer badge in the bottom-right corner, so it doesn't glare in a dark room. |

To choose for yourself, open the menu (☰) and tap **Big-screen view**. The choice is remembered on that
device. A link ending in `?wall=1` turns it on, `?wall=0` off and `?wall=auto` back to automatic.

## Hand over to someone else

**Hand over admin** creates a link that works once, for 10 minutes. Send it privately. When the new organiser
opens it, your access ends immediately, playback pauses, the song in progress counts as played, and they resume
when ready. Changed your mind? Use **Cancel handover and resume**.

If you lose access (a handover, a cleared browser) the organiser page says so; ask the current organiser to hand the
event over to you.

## End the event

**Swipe to More → End the event → End event → Yes, end the event now.** Two separate taps, nothing to type. Ending is
permanent. Songs that never played appear under **Queue** as **Carry over to a new event**: choose which to keep,
optionally shuffle within each style, and create the next event with the same planned time. Carried songs fit in
that time minus one minute. The copies belong to a neutral "system" contributor that follows the same fairness
rules, and you can remove any before starting.

## Past events

`/h/<code>` shows a read-only playlist of everything requested at an event: titles, artists and styles, no names.

## Playing Spotify songs

On the organiser page, a song with a Spotify link plays in Spotify's own player when no local file matches. Use a browser signed in to Spotify Premium, or Spotify offers only a 30-second preview; Qroove then refuses to start the song and offers the link and **Mark started**. You still need the licences to play music at your venue.
