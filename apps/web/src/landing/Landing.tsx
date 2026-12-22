import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { PartyPopper, QrCode, ScanLine, SlidersHorizontal } from 'lucide-react';
import { BRAND } from '@qroove/config';
import { adminApi, organiserPath } from '../admin/adminApi';
import { api, ApiError } from '../shared/api';
import { CodeInput } from '../shared/CodeInput';
import { InfoTip } from '../shared/InfoTip';
import { isAndroidBrowser, isApp, isTv, scanRoomCode } from '../shared/native';

/** Everything fits one phone screen: the code boxes come first, like a quiz app. */
export function Landing() {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const go = useNavigate();
  const app = isApp();

  async function enter(c: string) {
    setBusy(true);
    setProblem(null);
    try {
      await api.bySlug(c);
      go(`/e/${c}`);
    } catch (e) {
      setProblem(
        e instanceof ApiError && e.status === 404
          ? 'No event has that code.'
          : 'Could not check that code. Try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  /** One tap: an event with the default settings and starter songs, straight to the console. */
  async function create() {
    setBusy(true);
    setProblem(null);
    try {
      const made = await adminApi.create({
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        starter: true,
      });
      go(organiserPath(made), { replace: true });
    } catch (e) {
      setProblem(
        e instanceof ApiError ? `${e.message} ${e.action}` : 'Could not create the event.',
      );
      setBusy(false);
    }
  }

  const scan = () =>
    void scanRoomCode().then((path) => {
      if (path) go(path);
      else if (path === null) setProblem('That is not a Qroove room code.');
    });

  // One event on this screen: the code. Scan sits on the code's right edge; creating is the
  // second thing, with planning in detail as its own round button beside it (user feedback, 2026-12-22).
  return (
    <div className="landing">
      <h1>Enter code</h1>
      <div className="landing-code">
        <CodeInput
          value={code}
          groupSize={3}
          onChange={(v) => {
            setCode(v);
            if (v.length < 6) setProblem(null);
          }}
          onComplete={(v) => void enter(v)}
          disabled={busy}
        />
        {app && !isTv() ? (
          <button
            type="button"
            className="btn ghost icon-btn landing-scan"
            aria-label="Scan QR"
            title="Scan QR"
            disabled={busy}
            onClick={scan}
          >
            <ScanLine aria-hidden size={26} strokeWidth={1.75} />
          </button>
        ) : null}
      </div>
      <div className="landing-msg" role="status" aria-live="polite">
        {problem ? (
          <p className="error">{problem}</p>
        ) : app && !isTv() ? null : (
          <p className="muted landing-hint">
            <QrCode aria-hidden size={20} strokeWidth={1.75} /> or scan the QR
          </p>
        )}
      </div>
      <div className="landing-actions">
        <div className="landing-create">
          <button
            type="button"
            className="btn primary landing-host"
            data-tv-focus
            disabled={busy}
            onClick={() => void create()}
          >
            <PartyPopper aria-hidden size={22} strokeWidth={1.75} /> Quick Create event
          </button>
          <Link
            to="/new"
            className="btn landing-plan"
            aria-label="Plan in detail"
            title="Plan in detail"
          >
            <SlidersHorizontal aria-hidden size={22} strokeWidth={1.75} />
          </Link>
        </div>
        <InfoTip label="About hosting">
          2 hours · Salsa and Bachata in turn · 20 songs each. Change any of it once the music is
          on.
        </InfoTip>
      </div>
      {isAndroidBrowser() && !isTv() ? (
        // Hosting from an Android phone: the app keeps the screen on and rides out a weak network.
        // Google's official badge, unaltered (Play brand guidelines); the image carries its own margin.
        <a className="landing-android" href={BRAND.android.playUrl}>
          <img
            src="/badges/google-play-en.png"
            alt="Get it on Google Play"
            width={646}
            height={250}
          />
        </a>
      ) : null}
    </div>
  );
}
