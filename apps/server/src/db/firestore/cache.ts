import type { EventDoc, ParticipantDoc, RequestDoc } from '../types.js';

/**
 * The last known songs and nicknames of recent events, so a change costs one document read instead
 * of the whole song list (Firestore bills every document returned; the free tier is 50,000 a day).
 *
 * Never trusted on its own: a caller reads the event document first, and an entry counts only if
 * it was stored for that exact state. That holds across two instances (a rolling deploy), because
 *  - every write to a request bumps `event.version` in the same transaction, and
 *  - every join adds to `event.codenames` in the same transaction.
 */
interface Entry {
  version: number;
  requests: Map<string, RequestDoc>;
  joined: number;
  nicknames: Record<string, string | null>;
}

export interface TxChanges {
  /** The event as read, and as written (null: the event document was not written). */
  read: EventDoc;
  written: EventDoc | null;
  /** Every request of the event, if this transaction read them all from the database. */
  loaded: RequestDoc[] | null;
  requests: readonly RequestDoc[];
  participants: readonly ParticipantDoc[];
}

const joinedOf = (e: EventDoc) => e.codenames?.length ?? 0;
const byId = (list: readonly RequestDoc[]) => new Map(list.map((r) => [r.id, r]));

export class EventCache {
  private readonly entries = new Map<string, Entry>();

  constructor(private readonly max = 50) {}

  /** The songs of `event` as it was just read, or null when they must be loaded. */
  requests(event: EventDoc): RequestDoc[] | null {
    const c = this.entries.get(event.id);
    return c && c.version === event.version ? structuredClone([...c.requests.values()]) : null;
  }

  nicknames(event: EventDoc): Record<string, string | null> | null {
    const c = this.entries.get(event.id);
    return c && c.joined === joinedOf(event) ? { ...c.nicknames } : null;
  }

  /** Stores a consistent snapshot. Never replaces a newer one. */
  store(event: EventDoc, requests: RequestDoc[], nicknames: Record<string, string | null>) {
    const old = this.entries.get(event.id);
    if (old && (old.version > event.version || old.joined > joinedOf(event))) return;
    this.set(event.id, {
      version: event.version,
      requests: byId(structuredClone(requests)),
      joined: joinedOf(event),
      nicknames: { ...nicknames },
    });
  }

  /** Carries a committed transaction into the cache. */
  committed(id: string, t: TxChanges) {
    const c = this.entries.get(id);
    if (!c) return;
    const now = t.written ?? t.read;
    const bumped = now.version > t.read.version;
    const base =
      c.version === t.read.version ? c.requests : t.loaded ? byId(structuredClone(t.loaded)) : null;
    // Songs changed without a version bump could not be noticed by a second instance either.
    if (!base || c.joined !== joinedOf(t.read) || (t.requests.length > 0 && !bumped)) {
      this.entries.delete(id);
      return;
    }
    const requests = new Map(base);
    for (const r of t.requests) requests.set(r.id, structuredClone(r));
    const nicknames = { ...c.nicknames };
    for (const p of t.participants) nicknames[p.id] = p.nickname;
    this.set(id, { version: now.version, requests, joined: joinedOf(now), nicknames });
  }

  forget(id: string) {
    this.entries.delete(id);
  }

  private set(id: string, e: Entry) {
    this.entries.delete(id); // re-insert: the map's order is least recently changed first
    this.entries.set(id, e);
    if (this.entries.size > this.max) this.entries.delete(this.entries.keys().next().value!);
  }
}
