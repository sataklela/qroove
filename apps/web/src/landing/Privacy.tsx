import { BRAND } from '@qroove/config';

export function Privacy() {
  return (
    <article className="stack">
      <h1>Privacy</h1>
      <p>Qroove needs no account. In short:</p>
      <ul>
        <li>
          This device gets a random pass for each event you join. It is stored in your browser only.
        </li>
        <li>
          We store the songs you add and the name you join with, which shows the organiser who added
          each song.
        </li>
        <li>Participant records are deleted 30 days after an event ends.</li>
        <li>No audio is stored or streamed by Qroove. There are no ads or trackers.</li>
        <li>
          Searching sends your search words to Spotify. Pasting a link sends only the song id to the
          music service it came from to read its title.
        </li>
      </ul>
      <h2>Google user data (YouTube sign-in)</h2>
      <p>
        Signing in with Google is optional. It only lets you pick songs from your own YouTube
        playlists. If you never sign in, none of this applies.
      </p>
      <h3>What we access</h3>
      <p>
        We ask for one permission, <code>youtube.readonly</code> (view your YouTube account). With
        it we read only: the names and ids of your playlists (including Liked music), the video ids
        in a playlist you open, and those videos’ titles, channel names and lengths. We do not read
        your email, contacts, history, comments or anything else, and we never change your account.
      </p>
      <h3>How we use it</h3>
      <p>
        Only to show you your playlists and their songs so you can choose songs to add to an event
        queue. Nothing else: no advertising, no profiling, no selling, and no training of AI models.
      </p>
      <h3>Who we share it with</h3>
      <p>
        We do not sell, share, transfer or disclose Google user data to anyone. Requests go only
        between your browser, our server and Google. Sataklela runs the server that handles these
        requests; the company we rent it from does not receive the data for its own use. A song you
        choose to add (its title, artist and YouTube link) becomes part of that event’s queue and is
        visible to the organiser and guests of that event, as any added song is.
      </p>
      <h3>How we protect it</h3>
      <ul>
        <li>All traffic uses HTTPS.</li>
        <li>
          Your Google sign-in token is encrypted (AES-256-GCM) and kept in a secure, HttpOnly cookie
          on your own device. It is never stored in our database and never given to the web page.
        </li>
        <li>
          Playlist and video details are fetched when you ask for them, used to answer that request,
          and not saved on our server.
        </li>
      </ul>
      <h3>How long we keep it, and how to delete it</h3>
      <ul>
        <li>
          We keep no Google user data on our server. The encrypted sign-in cookie lasts at most 180
          days.
        </li>
        <li>
          Tap “Sign out of Google” under My YouTube playlist: we revoke Qroove’s access at Google
          and delete the cookie straight away. You can also remove Qroove’s access at any time at{' '}
          <a href="https://myaccount.google.com/permissions">myaccount.google.com/permissions</a>.
        </li>
        <li>
          Songs you added to a queue stay with that event; ask the organiser, or contact us, to have
          one removed.
        </li>
      </ul>
      <p>
        Qroove’s use of information received from Google APIs adheres to the{' '}
        <a href="https://developers.google.com/terms/api-services-user-data-policy">
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements.
      </p>
      <h2 id="instagram">Instagram (our @qroove_official comics)</h2>
      <p>
        Qroove runs one Instagram account, @qroove_official, which posts short comics about the
        music at dance socials. This section applies to Instagram accounts whose public posts we
        read for it. It does not involve anyone who uses the Qroove app.
      </p>
      <h3>What we access</h3>
      <p>
        Through Meta’s Instagram Graph API we read public posts from public business and creator
        accounts of dance socials, schools, DJs and festivals, and public posts under dance
        hashtags. For each post we read the account’s username, the caption, the link, the time it
        was posted and its like and comment counts. We never read private accounts, direct messages,
        followers, or anyone’s photos or videos, and we never copy anyone’s media.
      </p>
      <h3>How we use it</h3>
      <p>
        Only to decide whether a post is about the music at a social and, if it is, to draw our own
        comic in reply. A comic that replies to a post credits its author by username, with a link
        to their post. We post nothing on anyone else’s account and send no comments or messages. No
        advertising, no profiling, no selling, and no training of AI models.
      </p>
      <h3>Who we share it with</h3>
      <p>
        The caption and username of a post we read are sent to Anthropic’s API, which checks whether
        the post fits and helps write our comic. Anthropic processes it on our behalf and does not
        use it to train its models. Nothing else is shared, sold or transferred.
      </p>
      <h3 id="instagram-deletion">How long we keep it, and how to delete it</h3>
      <ul>
        <li>We keep the ids of posts we have read for 90 days, so we do not read them twice.</li>
        <li>
          We keep the username of an account we have credited for 30 days, so we credit the same
          account at most once a month.
        </li>
        <li>
          We keep no captions, counts or media after the daily run. A published comic keeps its
          credit and link for as long as the comic is up.
        </li>
        <li>
          To have your data deleted, a comic that credits you taken down, or your account never read
          again: email {BRAND.privacyEmail} or send @qroove_official a message on Instagram. We act
          within 7 days and confirm when it is done.
        </li>
      </ul>
      <p>
        Questions or deletion requests: email{' '}
        <a href={`mailto:${BRAND.privacyEmail}`}>{BRAND.privacyEmail}</a>.
      </p>
      <p>
        The full details are in the{' '}
        <a href={`${BRAND.docsPath}/privacy`}>privacy page in the docs</a>.
      </p>
    </article>
  );
}
