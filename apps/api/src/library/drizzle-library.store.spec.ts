import { DrizzleLibraryStore, groupBy } from './drizzle-library.store.js';

/** Chainable stand-in for drizzle: every builder call returns itself, awaiting it gives no rows */
function fakeDb(): unknown {
  const q: unknown = new Proxy(function () {}, {
    get: (_, key) => (key === 'then' ? (resolve: (rows: unknown[]) => void) => resolve([]) : q),
    apply: () => q,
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
