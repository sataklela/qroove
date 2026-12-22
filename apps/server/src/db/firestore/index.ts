import { createHash } from 'node:crypto';
import { DomainError } from '@qroove/contracts';
import type { YouTubeMatchDoc } from '../types.js';
import type {
  DocumentReference,
  DocumentSnapshot,
  Firestore,
  Query,
  Transaction,
} from 'firebase-admin/firestore';
import type { EventTx, PrefetchKeys, Repository } from '../ports.js';
import type {
  AdminGrantDoc,
  AuditDoc,
  EventAggregate,
  EventDoc,
  HandoverOfferDoc,
  IdempotencyDoc,
  NewEventBundle,
  PurgeCutoffs,
  PurgeReport,
  ParticipantDoc,
  PlaybackDoc,
  RecordingKeyDoc,
  RequestDoc,
  RequestFilter,
} from '../types.js';

import { EventCache, type TxChanges } from './cache.js';

/**
 * Storage notes: all times are epoch-ms numbers (no Firestore Timestamps), so the domain never sees
 * adapter types. Client-supplied keys (recording keys, idempotency keys) are hashed into doc ids
 * because they may contain `/`.
 */
const hashId = (s: string) => createHash('sha256').update(s).digest('hex');
const bySeq = (a: RequestDoc, b: RequestDoc) =>
  a.acceptedSeq - b.acceptedSeq || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** gRPC RESOURCE_EXHAUSTED: the project's daily quota is used up (runbook: firebase). */
const isQuotaError = (e: unknown) => (e as { code?: unknown } | null)?.code === 8;

/**
 * Turns "quota exceeded" into a plain BUSY. Inside a transaction this also stops the SDK from
 * retrying for minutes, which held up every later command for the same event.
 */
async function failFast<T>(p: Promise<T>): Promise<T> {
  try {
    return await p;
  } catch (e) {
    if (isQuotaError(e)) {
      console.error('Firestore quota exceeded: see docs/src/runbook/firebase.md');
      throw new DomainError('BUSY');
    }
    throw e;
  }
}

export class FirestoreRepository implements Repository {
  private readonly cache = new EventCache();
  /** Billed document reads and round trips for them since start (tests hold the budget with it). */
  readonly usage = { reads: 0, trips: 0 };

  constructor(private readonly db: Firestore) {}

  private event(id: string) {
    return this.db.collection('events').doc(id);
  }

  /**
   * Transactions on one event are queued in-process first. Every command rewrites the same event
   * document, so concurrent transactions would just abort and retry each other (measured: p95 > 50 s
   * with 25 simultaneous submitters). Production runs one instance, so the queue removes the
   * contention; Firestore transactions still guarantee correctness if a second instance appears.
   */
  private readonly tails = new Map<string, Promise<unknown>>();

  runInTransaction<T>(eventId: string, fn: (tx: EventTx) => Promise<T>): Promise<T> {
    const prev = this.tails.get(eventId) ?? Promise.resolve();
    const run = prev.then(() => this.transact(eventId, fn));
    const tail = run.then(
      () => undefined,
      () => undefined,
    );
    this.tails.set(eventId, tail);
    void tail.then(() => {
      if (this.tails.get(eventId) === tail) this.tails.delete(eventId);
    });
    return run;
  }

  private async transact<T>(eventId: string, fn: (tx: EventTx) => Promise<T>): Promise<T> {
    const ref = this.event(eventId);
    let last: FirestoreTx | null = null;
    const result = await failFast(
      this.db.runTransaction(
        async (t) => {
          const tx = new FirestoreTx(t, ref, this.cache, this.usage);
          last = tx;
          const r = await fn(tx);
          tx.flush();
          return r;
        },
        { maxAttempts: 10 },
      ),
    );
    const changes = (last as FirestoreTx | null)?.changes();
    if (changes) this.cache.committed(eventId, changes);
    return result;
  }

  async createEvent(b: NewEventBundle): Promise<boolean> {
    const slugRef = this.db.collection('slugs').doc(b.event.publicSlug);
    const ref = this.event(b.event.id);
    return failFast(
      this.db.runTransaction(async (t) => {
        if ((await failFast(t.get(slugRef))).exists) return false;
        t.set(slugRef, { eventId: b.event.id });
        t.set(ref, b.event);
        for (const p of b.participants ?? []) t.set(ref.collection('participants').doc(p.id), p);
        for (const r of b.requests ?? []) t.set(ref.collection('requests').doc(r.id), r);
        for (const k of b.recordingKeys ?? [])
          t.set(ref.collection('recordingKeys').doc(hashId(k.key)), k);
        for (const g of b.adminGrants) t.set(ref.collection('adminGrants').doc(g.id), g);
        return true;
      }),
    );
  }

  async findEventBySlug(slug: string): Promise<EventDoc | null> {
    const s = await failFast(this.db.collection('slugs').doc(slug).get());
    this.usage.reads++;
    if (!s.exists) return null;
    return this.readEvent((s.data() as { eventId: string }).eventId);
  }

  private async readEvent(eventId: string): Promise<EventDoc | null> {
    const e = await failFast(this.event(eventId).get());
    this.usage.reads++;
    return e.exists ? (e.data() as EventDoc) : null;
  }

  async getEventPublic(eventId: string): Promise<EventAggregate | null> {
    const event = await this.readEvent(eventId);
    if (!event) return null;
    const requests = this.cache.requests(event);
    const nicknames = this.cache.nicknames(event);
    if (requests && nicknames) return { event, requests: requests.sort(bySeq), nicknames };
    return this.loadAggregate(eventId);
  }

  /** Reads everything at one moment, so the songs stored for a version are that version's songs. */
  private async loadAggregate(eventId: string): Promise<EventAggregate | null> {
    const ref = this.event(eventId);
    const agg = await failFast(
      this.db.runTransaction(
        async (t) => {
          const [e, reqs, parts] = await failFast(
            Promise.all([
              t.get(ref),
              t.get(ref.collection('requests')),
              t.get(ref.collection('participants')),
            ]),
          );
          this.usage.reads += 1 + reqs.size + parts.size;
          if (!e.exists) return null;
          return {
            event: e.data() as EventDoc,
            requests: reqs.docs.map((d) => d.data() as RequestDoc).sort(bySeq),
            nicknames: Object.fromEntries(
              parts.docs.map((d) => {
                const p = d.data() as ParticipantDoc;
                return [p.id, p.nickname];
              }),
            ),
          };
        },
        { readOnly: true },
      ),
    );
    if (agg) this.cache.store(agg.event, agg.requests, agg.nicknames);
    return agg;
  }

  subscribe(eventId: string, cb: (event: EventDoc) => void): () => void {
    return this.event(eventId).onSnapshot((snap) => {
      this.usage.reads++;
      if (snap.exists) cb(snap.data() as EventDoc);
    });
  }

  async listAudit(eventId: string): Promise<AuditDoc[]> {
    const snap = await this.event(eventId).collection('audit').get();
    return snap.docs.map((d) => d.data() as AuditDoc).sort((a, b) => a.at - b.at);
  }

  async getYouTubeMatch(spotifyId: string): Promise<YouTubeMatchDoc | null> {
    const snap = await failFast(this.db.collection('ytMatch').doc(spotifyId).get());
    return snap.exists ? (snap.data() as YouTubeMatchDoc) : null;
  }

  async putYouTubeMatch(spotifyId: string, match: YouTubeMatchDoc): Promise<void> {
    await this.db.collection('ytMatch').doc(spotifyId).set(match);
  }

  async purge(c: PurgeCutoffs): Promise<PurgeReport> {
    const r: PurgeReport = {
      draftsDeleted: 0,
      participantsDeleted: 0,
      auditDeleted: 0,
      idempotencyDeleted: 0,
    };
    const events = await this.db
      .collection('events')
      .select('state', 'createdAt', 'endedAt', 'publicSlug')
      .get();
    for (const doc of events.docs) {
      const e = doc.data() as Pick<EventDoc, 'state' | 'createdAt' | 'endedAt' | 'publicSlug'>;
      const ref = doc.ref;
      if (e.state === 'DRAFT' && e.createdAt < c.draftsBefore) {
        this.cache.forget(ref.id);
        await this.db.recursiveDelete(ref);
        await this.db.collection('slugs').doc(e.publicSlug).delete();
        r.draftsDeleted++;
        continue;
      }
      if (e.endedAt !== null && e.endedAt < c.participantsEndedBefore) {
        r.participantsDeleted += await this.deleteAll(ref.collection('participants'));
        this.cache.forget(ref.id);
      }
      r.auditDeleted += await this.deleteAll(
        ref.collection('audit').where('at', '<', c.auditBefore),
      );
      r.idempotencyDeleted += await this.deleteAll(
        ref.collection('idempotency').where('at', '<', c.idempotencyBefore),
      );
    }
    return r;
  }

  private async deleteAll(q: Query): Promise<number> {
    let n = 0;
    for (;;) {
      const snap = await q.limit(400).get();
      if (snap.empty) return n;
      const batch = this.db.batch();
      for (const d of snap.docs) batch.delete(d.ref);
      await batch.commit();
      n += snap.size;
    }
  }

  async close(): Promise<void> {
    await this.db.terminate();
  }
}

class FirestoreTx implements EventTx {
  private readonly writes: Array<() => void> = [];
  /** Documents read by `prefetch`, by path. Part of this transaction, so as current as any read. */
  private readonly fetched = new Map<string, DocumentSnapshot>();
  private readEvent: EventDoc | null = null;
  private writtenEvent: EventDoc | null = null;
  private loaded: RequestDoc[] | null = null;
  private readonly requestPuts: RequestDoc[] = [];
  private readonly participantPuts: ParticipantDoc[] = [];

  constructor(
    private readonly t: Transaction,
    private readonly ref: DocumentReference,
    private readonly cache: EventCache,
    private readonly usage: { reads: number; trips: number },
  ) {}

  /** What this transaction did, for the cache; null when it never read the event. */
  changes(): TxChanges | null {
    if (!this.readEvent) return null;
    return {
      read: this.readEvent,
      written: this.writtenEvent,
      loaded: this.loaded,
      requests: this.requestPuts,
      participants: this.participantPuts,
    };
  }

  flush() {
    for (const w of this.writes) w();
  }

  private guard() {
    if (this.writes.length > 0) throw new Error('Transaction read after write: do all reads first');
  }

  private async get<T>(ref: DocumentReference): Promise<T | null> {
    this.guard();
    let s = this.fetched.get(ref.path);
    if (!s) {
      s = await failFast(this.t.get(ref));
      this.usage.reads++;
      this.usage.trips++;
    }
    return s.exists ? (s.data() as T) : null;
  }

  private put(ref: DocumentReference, data: object) {
    this.writes.push(() => void this.t.set(ref, data));
  }

  private col(name: string) {
    return this.ref.collection(name);
  }

  async prefetch(k: PrefetchKeys) {
    this.guard();
    const refs = [this.ref];
    if (k.idempotencyKey) refs.push(this.col('idempotency').doc(hashId(k.idempotencyKey)));
    if (k.participantId) refs.push(this.col('participants').doc(k.participantId));
    if (k.adminGrantId) refs.push(this.col('adminGrants').doc(k.adminGrantId));
    for (const key of new Set(k.recordingKeys))
      refs.push(this.col('recordingKeys').doc(hashId(key)));
    const snaps = await failFast(this.t.getAll(...refs));
    this.usage.reads += snaps.length;
    this.usage.trips++;
    for (const s of snaps) this.fetched.set(s.ref.path, s);
  }

  async getEvent() {
    const e = await this.get<EventDoc>(this.ref);
    // Copied: a command may change the object it was given.
    this.readEvent = e && structuredClone(e);
    return e;
  }
  putEvent(doc: EventDoc, opts?: { silent?: boolean }) {
    const version = doc.version + (opts?.silent ? 0 : 1);
    this.writtenEvent = structuredClone({ ...doc, version });
    this.put(this.ref, this.writtenEvent);
    return version;
  }

  getParticipant(id: string) {
    return this.get<ParticipantDoc>(this.col('participants').doc(id));
  }
  putParticipant(p: ParticipantDoc) {
    this.participantPuts.push(p);
    this.put(this.col('participants').doc(p.id), p);
  }

  getRequest(id: string) {
    return this.get<RequestDoc>(this.col('requests').doc(id));
  }
  putRequest(r: RequestDoc) {
    this.requestPuts.push(r);
    this.put(this.col('requests').doc(r.id), r);
  }
  async listRequests(filter: RequestFilter = {}) {
    this.guard();
    // The event document was read (and so locked) by this transaction, and no song can change
    // without it, so songs stored for that version are current.
    const known = this.readEvent && this.cache.requests(this.readEvent);
    if (known) {
      return known
        .filter(
          (r) =>
            (filter.ownerId === undefined || r.ownerId === filter.ownerId) &&
            (filter.states === undefined || filter.states.includes(r.state)),
        )
        .sort(bySeq);
    }
    let q: Query = this.col('requests');
    if (filter.ownerId !== undefined) q = q.where('ownerId', '==', filter.ownerId);
    if (filter.states !== undefined) {
      if (filter.states.length === 0) return [];
      // Firestore `in` allows 30 values; there are 11 states.
      q = q.where('state', 'in', [...filter.states]);
    }
    const snap = await failFast(this.t.get(q));
    this.usage.reads += snap.size;
    this.usage.trips++;
    const list = snap.docs.map((d) => d.data() as RequestDoc).sort(bySeq);
    if (filter.ownerId === undefined && filter.states === undefined) {
      this.loaded = structuredClone(list);
    }
    return list;
  }

  getRecordingKey(key: string) {
    return this.get<RecordingKeyDoc>(this.col('recordingKeys').doc(hashId(key)));
  }
  putRecordingKey(k: RecordingKeyDoc) {
    this.put(this.col('recordingKeys').doc(hashId(k.key)), k);
  }

  getPlayback(seq: number) {
    return this.get<PlaybackDoc>(this.col('playback').doc(String(seq)));
  }
  putPlayback(p: PlaybackDoc) {
    this.put(this.col('playback').doc(String(p.seq)), p);
  }

  appendAudit(a: AuditDoc) {
    this.put(this.col('audit').doc(), a);
  }

  getIdempotency(key: string) {
    return this.get<IdempotencyDoc>(this.col('idempotency').doc(hashId(key)));
  }
  putIdempotency(i: IdempotencyDoc) {
    this.put(this.col('idempotency').doc(hashId(i.key)), i);
  }

  getAdminGrant(id: string) {
    return this.get<AdminGrantDoc>(this.col('adminGrants').doc(id));
  }
  async listAdminGrants() {
    this.guard();
    const snap = await this.t.get(this.col('adminGrants'));
    return snap.docs.map((d) => d.data() as AdminGrantDoc);
  }
  putAdminGrant(g: AdminGrantDoc) {
    this.put(this.col('adminGrants').doc(g.id), g);
  }

  getHandoverOffer(id: string) {
    return this.get<HandoverOfferDoc>(this.col('handoverOffers').doc(id));
  }
  putHandoverOffer(o: HandoverOfferDoc) {
    this.put(this.col('handoverOffers').doc(o.id), o);
  }
}
