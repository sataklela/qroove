import { afterAll, describe, expect, it } from 'vitest';
import type { Repository } from '../../src/db/ports.js';
import * as cmd from '../../src/domain/commands/index.js';
import { guest, liveEvent, makeDeps, snap, track } from '../helpers.js';

// Emulator only (see firestore.test.ts). Firestore bills every document returned and the free tier
// is 50,000 reads a day: on 2026-12-21 re-reading the song list on every change used it all up.
const skip = !process.env.FIRESTORE_EMULATOR_HOST;
const SONGS = 60;
type Counted = Repository & { usage: { reads: number; trips: number } };
const repos: Repository[] = [];
const make = async () => {
  const { createRepository } = await import('../../src/db/index.js');
  const repo = (await createRepository({
    NODE_ENV: 'test',
    PORT: 0,
    PUBLIC_BASE_URL: '',
    REPO_DRIVER: 'firestore',
    FIREBASE_PROJECT_ID: 'qroove-test',
  })) as Counted;
  repos.push(repo);
  return repo;
};
afterAll(async () => {
  await Promise.all(repos.map((r) => r.close().catch(() => undefined)));
});

async function party(repo: Counted) {
  const deps = makeDeps(repo);
  const ev = await liveEvent(deps, { submissionLimit: 100 });
  const g = await guest(deps, ev.eventId);
  for (let i = 0; i < SONGS; i++) {
    await cmd.submitRequest(deps, {
      ...g,
      style: i % 2 ? 'salsa' : 'bachata',
      track: track(`${ev.eventId}-${i}`),
    });
  }
  const c = await cmd.claimLease(deps, { eventId: ev.eventId, adminSecret: ev.adminSecret });
  const lease = { eventId: ev.eventId, leaseToken: c.leaseToken, epoch: c.lease.epoch };
  return { deps, ev, g, lease };
}

describe.skipIf(skip)('Firestore read budget', () => {
  it('changes a song for a handful of reads, however long the queue is', async () => {
    const repo = await make();
    const { deps, ev, lease } = await party(repo);
    const first = (await snap(deps, ev.eventId)).event.reservation!.requestId;
    await cmd.reportStarted(deps, { ...lease, requestId: first });

    const before = repo.usage.reads;
    await cmd.reportFinished(deps, { ...lease, requestId: first, outcome: 'PLAYED' });
    const next = (await snap(deps, ev.eventId)).event.reservation!.requestId;
    await cmd.reportStarted(deps, { ...lease, requestId: next });
    for (let screen = 0; screen < 5; screen++) await snap(deps, ev.eventId);
    expect(repo.usage.reads - before).toBeLessThan(20);
  });

  it('adds a song in one round trip, however many checks it needs', async () => {
    const repo = await make();
    const { deps, ev, g } = await party(repo);
    await snap(deps, ev.eventId);
    const before = { ...repo.usage };
    await cmd.submitRequest(deps, {
      ...g,
      style: 'salsa',
      track: {
        ...track(`${ev.eventId}-new`),
        aliasKeys: [`${ev.eventId}-alias`],
        looseKey: `${ev.eventId}-loose`,
      },
      idempotencyKey: 'one-trip',
    });
    expect(repo.usage.trips - before.trips).toBe(1);
    expect(repo.usage.reads - before.reads).toBeLessThanOrEqual(6);
  });

  it('never serves songs another instance has since changed', async () => {
    const [a, b] = [await make(), await make()];
    const { deps, ev, g, lease } = await party(a);
    const depsB = { ...deps, repo: b };
    await snap(depsB, ev.eventId); // b now holds the list

    const id = (await snap(deps, ev.eventId)).event.reservation!.requestId;
    await cmd.reportStarted(deps, { ...lease, requestId: id });
    expect((await snap(depsB, ev.eventId)).state(id)).toBe('PLAYING');

    // b writes on top of a's change, and a sees both.
    await cmd.reportFinished(depsB, { ...lease, requestId: id, outcome: 'PLAYED' });
    const added = await cmd.submitRequest(depsB, {
      ...g,
      style: 'salsa',
      track: track(`${ev.eventId}-late`),
    });
    const seen = await snap(deps, ev.eventId);
    expect(seen.state(id)).toBe('PLAYED');
    expect(seen.byId(added.request.id)).toBeDefined();
    expect(seen.requests).toHaveLength(SONGS + 1);
  });

  it('shows a guest who joined, here or through another instance', async () => {
    const [a, b] = [await make(), await make()];
    const { deps, ev } = await party(a);
    await snap(deps, ev.eventId);
    const here = await guest(deps, ev.eventId);
    const there = await guest({ ...deps, repo: b }, ev.eventId);
    const names = (await snap(deps, ev.eventId)).nicknames;
    expect(names[here.participantId]).toBeTruthy();
    expect(names[there.participantId]).toBeTruthy();
  });

  it('a change made to a returned list does not leak into later reads', async () => {
    const repo = await make();
    const { deps, ev } = await party(repo);
    const one = await snap(deps, ev.eventId);
    one.requests[0]!.title = 'tampered';
    expect((await snap(deps, ev.eventId)).requests[0]!.title).not.toBe('tampered');
  });
});
