import type { Firestore } from 'firebase-admin/firestore';
import { describe, expect, it, vi } from 'vitest';
import { FirestoreRepository } from '../src/db/firestore/index.js';
import { createEvent, startEvent } from '../src/domain/commands/event.js';
import { expectCode, makeDeps } from './helpers.js';

/** A database whose reads all fail like a used-up quota, and which retries that like the real SDK. */
function exhausted() {
  const attempts = vi.fn();
  const quota = () => Promise.reject(Object.assign(new Error('Quota exceeded.'), { code: 8 }));
  const ref = (): object => ({ get: quota, collection: () => ({ doc: ref, get: quota }) });
  const db = {
    collection: () => ({ doc: ref }),
    async runTransaction(fn: (t: object) => Promise<unknown>) {
      for (let n = 1; ; n++) {
        attempts();
        try {
          return await fn({ get: quota, getAll: quota, set: () => undefined });
        } catch (e) {
          if ((e as { code?: unknown }).code !== 8 || n === 10) throw e;
        }
      }
    },
  };
  return { repo: new FirestoreRepository(db as unknown as Firestore), attempts };
}

describe('Firestore quota used up', () => {
  it.each([
    ['creating an event', (d: ReturnType<typeof makeDeps>) => createEvent(d, { timezone: 'UTC' })],
    [
      'a command',
      (d: ReturnType<typeof makeDeps>) => startEvent(d, { eventId: 'e', adminSecret: 's' }),
    ],
  ])('says BUSY after one attempt: %s', async (_name, run) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { repo, attempts } = exhausted();
    await expectCode(run(makeDeps(repo)), 'BUSY');
    expect(attempts).toHaveBeenCalledTimes(1);
  });

  it('says BUSY for plain reads', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { repo } = exhausted();
    await expectCode(repo.getEventPublic('e'), 'BUSY');
    await expectCode(repo.findEventBySlug('ABC123'), 'BUSY');
    await expectCode(repo.getYouTubeMatch('x'), 'BUSY');
  });
});
