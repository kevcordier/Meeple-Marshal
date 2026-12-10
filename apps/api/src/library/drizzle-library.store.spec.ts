import { DrizzleLibraryStore, groupBy } from './drizzle-library.store.js';

/**
 * Chainable stand-in for drizzle: every builder call returns itself; each await gives the next of `results` (then no
 * rows). `calls` counts the builder methods used.
 */
function fakeDb(results: unknown[][] = [], calls = new Map<string, number>()): unknown {
  let last = '';
  const q: unknown = new Proxy(function () {}, {
    get: (_, key) => {
      if (key === 'then') return (resolve: (rows: unknown[]) => void) => resolve(results.shift() ?? []);
      last = String(key);
      return q;
    },
    apply: () => {
      calls.set(last, (calls.get(last) ?? 0) + 1);
      return q;
    },
  });
  return q;
}

/** A store that never connects (postgres.js connects on the first query), its database replaced by `fakeDb` */
function store() {
  const s = new DrizzleLibraryStore('postgres://test@localhost:1/none');
  Object.assign(s, { db: fakeDb() });
  const load = vi.spyOn(s as unknown as { loadBggGames: () => Promise<unknown[]> }, 'loadBggGames');
  return { s, load };
}

describe('DrizzleLibraryStore whole-table lists (BLK-057)', () => {
  it('reads the BGG games once for concurrent and later requests', async () => {
    const { s, load } = store();
    const [a, b] = await Promise.all([s.listBggGames(), s.listBggGames()]);
    await s.listBggGames();
    expect(a).toBe(b);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('reads them again after a write to the game rows', async () => {
    const { s, load } = store();
    await s.listBggGames();
    await s.detachCatalog([]);
    await s.listBggGames();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('does not keep a failed read', async () => {
    const { s, load } = store();
    load.mockRejectedValueOnce(new Error('db down'));
    await expect(s.listBggGames()).rejects.toThrow('db down');
    await expect(s.listBggGames()).resolves.toEqual([]);
    expect(load).toHaveBeenCalledTimes(2);
  });
});

describe('groupBy', () => {
  it('groups rows by key, keeping their order', () => {
    const rows = [
      { itemId: 1, v: 'a' },
      { itemId: 2, v: 'b' },
      { itemId: 1, v: 'c' },
    ];
    const groups = groupBy(rows, (r) => r.itemId);
    expect(groups.get(1)?.map((r) => r.v)).toEqual(['a', 'c']);
    expect(groups.get(2)?.map((r) => r.v)).toEqual(['b']);
    expect(groups.get(3)).toBeUndefined();
  });
});

describe('DrizzleLibraryStore.findGames light (BLK-059)', () => {
  const row = { id: 1, slug: 'a-game', name: 'A game', kind: 'game', bggId: 1, lang: null };
  const joins = async (light: boolean) => {
    const calls = new Map<string, number>();
    const s = new DrizzleLibraryStore('postgres://test@localhost:1/none');
    Object.assign(s, { db: fakeDb([[row]], calls) });
    const [game] = await s.findGames({ slugs: ['a-game'] }, light);
    expect(game.slug).toBe('a-game');
    return calls.get('innerJoin');
  };

  it('reads the mechanics but neither the BGG categories nor the families', async () => {
    expect(await joins(false)).toBe(3);
    expect(await joins(true)).toBe(1);
  });
});
