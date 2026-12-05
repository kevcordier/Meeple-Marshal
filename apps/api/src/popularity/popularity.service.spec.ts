import { popularityScore } from '@meeple-marshal/shared';
import { MIN_KEEP_DAYS, PopularityService, windowStart } from './popularity.service.js';
import { MemoryPopularityStore, PopularityStore } from './popularity.store.js';

const DAY = 24 * 60 * 60 * 1000;
const now = new Date('2026-06-30T12:00:00Z');
const daysAgo = (n: number) => new Date(now.getTime() - n * DAY);

function setup() {
  const store = new MemoryPopularityStore();
  return { store, service: new PopularityService(store) };
}

describe('popularityScore', () => {
  it('weights a play 5, a library add 3 and a page view 1', () => {
    expect(popularityScore({ play: 2, library: 1, view: 4 })).toBe(17);
    expect(popularityScore({})).toBe(0);
  });
});

describe('PopularityService', () => {
  it('scores the games per period, highest first, with their counts', async () => {
    const { service } = setup();
    await service.record('view', ['a', 'b'], daysAgo(1));
    await service.record('play', ['a'], daysAgo(2));
    await service.record('library', ['b'], daysAgo(10));
    await service.record('play', ['c'], daysAgo(100));

    const week = await service.scores('week', now);
    expect(week.since).toBe(daysAgo(7).toISOString());
    expect(week.entries).toEqual([
      { id: 'a', score: 6, views: 1, libraryAdds: 0, plays: 1 },
      { id: 'b', score: 1, views: 1, libraryAdds: 0, plays: 0 },
    ]);
    expect((await service.scores('month', now)).entries.map((e) => [e.id, e.score])).toEqual([
      ['a', 6],
      ['b', 4],
    ]);
    const all = await service.scores('all', now);
    expect(all.since).toBeUndefined();
    expect(all.entries.map((e) => [e.id, e.score])).toEqual([
      ['a', 6],
      ['c', 5],
      ['b', 4],
    ]);
  });

  it('includes an event exactly at the start of the window, not one just before', async () => {
    const { service } = setup();
    await service.record('view', ['edge'], daysAgo(7));
    await service.record('view', ['out'], new Date(daysAgo(7).getTime() - 1));
    expect((await service.scores('week', now)).entries.map((e) => e.id)).toEqual(['edge']);
    expect((await service.scores('month', now)).entries.map((e) => e.id)).toEqual(['edge', 'out']);
  });

  it('orders equal scores by id', async () => {
    const { service } = setup();
    await service.record('view', ['b', 'a'], daysAgo(1));
    expect((await service.scores('week', now)).entries.map((e) => e.id)).toEqual(['a', 'b']);
  });

  it('records one event per distinct game id', async () => {
    const { service } = setup();
    await service.record('library', ['a', 'a', '', 'b'], daysAgo(1));
    expect((await service.scores('all', now)).entries.map((e) => [e.id, e.libraryAdds])).toEqual([
      ['a', 1],
      ['b', 1],
    ]);
  });

  it('never throws when the store fails', async () => {
    const store = { record: () => Promise.reject(new Error('db down')) } as unknown as PopularityStore;
    const service = new PopularityService(store);
    await expect(service.record('play', ['a'])).resolves.toBeUndefined();
  });

  it('keeps every score identical after a compaction', async () => {
    const { store, service } = setup();
    for (const [days, kind, id] of [
      [1, 'view', 'a'],
      [6, 'play', 'a'],
      [20, 'library', 'b'],
      [29, 'play', 'b'],
      [30, 'view', 'c'],
      [31, 'play', 'c'],
      [45, 'library', 'a'],
      [400, 'play', 'b'],
    ] as const) {
      await service.record(kind, [id], daysAgo(days));
    }
    const snapshot = () => Promise.all((['week', 'month', 'all'] as const).map((p) => service.scores(p, now)));
    const before = await snapshot();

    expect(await service.compact(now)).toBe(3);
    expect(await snapshot()).toEqual(before);
    // Nothing left to fold; an event at the edge of the month window stays raw
    expect(await service.compact(now)).toBe(0);
    expect(await store.counts(daysAgo(MIN_KEEP_DAYS))).toContainEqual({ gameId: 'c', kind: 'view', count: 1 });
    // A later compaction adds to the existing totals
    await service.record('play', ['b'], daysAgo(40));
    expect(await service.compact(now)).toBe(1);
    expect((await service.scores('all', now)).entries.find((e) => e.id === 'b')?.plays).toBe(3);
  });

  it('rejects a compaction that would cut into the monthly window', async () => {
    const { service } = setup();
    await expect(service.compact(now, 29)).rejects.toThrow(RangeError);
    await expect(service.compact(now, Number.NaN)).rejects.toThrow(RangeError);
    await expect(service.compact(now, 60)).resolves.toBe(0);
  });

  it('starts the rolling windows 7 and 30 days back', () => {
    expect(windowStart('week', now)).toEqual(daysAgo(7));
    expect(windowStart('month', now)).toEqual(daysAgo(30));
    expect(windowStart('all', now)).toBeUndefined();
  });
});
