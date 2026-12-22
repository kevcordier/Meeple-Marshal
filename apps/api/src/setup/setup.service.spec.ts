import { GamesService } from '../games/games.service.js';
import { seededLibrary } from '../../test/served.js';
import type { BggClient } from '../library/bgg.client.js';
import { LibraryService } from '../library/library.service.js';
import { MemoryLibraryStore } from '../library/library.store.js';
import { SetupService } from './setup.service.js';
import { PopularityService } from '../popularity/popularity.service.js';
import { MemoryPopularityStore } from '../popularity/popularity.store.js';

describe('SetupService (Lost Ruins of Arnak)', () => {
  const games = new GamesService();
  games.reload();
  const setup = new SetupService(games, seededLibrary(games));
  const slug = 'lost-ruins-of-arnak-2020';

  it('filters steps by player count and expansions', async () => {
    const r = await setup.resolve(slug, { players: 3, expansions: [] });
    const ids = r.steps.map((s) => s.id);
    expect(ids).not.toContain('twisted-paths');
    expect(ids).not.toContain('leaders');
    expect(ids).not.toContain('solo');
    expect(r.steps.find((s) => s.id === 'research')!.text).toContain('3 tile(s)');
  });

  it('draws one leader per player among the owned expansions', async () => {
    const r = await setup.resolve(slug, { players: 4, expansions: ['lost-ruins-of-arnak-expedition-leaders-2021'], seed: 42 });
    const leaders = r.steps.find((s) => s.id === 'leaders')!;
    expect(leaders.picksByPlayer).toHaveLength(4);
    expect(leaders.picks!.every((p) => p.expansion === 'lost-ruins-of-arnak-expedition-leaders-2021')).toBe(true);
    expect(new Set(leaders.picks!.map((p) => p.id)).size).toBe(4);
  });

  it('is reproducible with the same seed', async () => {
    const a = await setup.resolve(slug, { players: 2, seed: 7 });
    const b = await setup.resolve(slug, { players: 2, seed: 7 });
    expect(a).toEqual(b);
  });

  it('draws a temple only for the main board', async () => {
    const exp = ['lost-ruins-of-arnak-expedition-leaders-2021', 'lost-ruins-of-arnak-the-missing-expedition-2023', 'lost-ruins-of-arnak-twisted-paths-2025'];
    const temple = async (board: string) =>
      (await setup.resolve(slug, { players: 2, expansions: exp, seed: 3, choices: { board: [board] } })).steps.find((s) => s.id === 'temple');
    expect((await temple('bird'))!.picks).toHaveLength(1);
    expect(await temple('snake')).toBeDefined();
    expect(await temple('owl')).toBeUndefined();
    expect(await temple('spider')).toBeUndefined();
  });

  it('lets players pick the temple module', async () => {
    const r = await setup.resolve(slug, {
      players: 2,
      expansions: ['lost-ruins-of-arnak-the-missing-expedition-2023'],
      choices: { board: ['bird'], temple: ['waterfall'] },
    });
    expect(r.steps.find((s) => s.id === 'temple')!.picks![0].id).toBe('waterfall');
  });

  it('grafts the steps of a drawn module where they belong', async () => {
    const r = await setup.resolve(slug, {
      players: 3,
      expansions: ['lost-ruins-of-arnak-the-missing-expedition-2023'],
      seed: 5,
      choices: { board: ['snake'], temple: ['waterfall'] },
    });
    const ids = r.steps.map((s) => s.id);
    expect(r.modules).toEqual(['waterfall']);
    // without `after`: right after the step that drew the module; with `after: sites`: after the sites
    expect(ids.indexOf('waterfall--cataracts')).toBe(ids.indexOf('temple') + 1);
    expect(ids.indexOf('waterfall--hidden-site')).toBe(ids.indexOf('sites') + 1);
    const hidden = r.steps.find((s) => s.id === 'waterfall--hidden-site')!;
    expect(hidden.module).toBe('waterfall');
    expect(hidden.text).toContain('3 random level site(s)');
  });

  it('applies module step conditions and translations', async () => {
    const solo = await setup.resolve(slug, { players: 1, expansions: ['lost-ruins-of-arnak-twisted-paths-2025'], choices: { board: ['owl'] } });
    const ids = solo.steps.map((s) => s.id);
    expect(ids).toContain('owl--rival');
    expect(ids.indexOf('owl--rival')).toBe(ids.indexOf('solo') + 1);
    const duo = await setup.resolve(slug, { players: 2, expansions: ['lost-ruins-of-arnak-twisted-paths-2025'], choices: { board: ['owl'] } });
    expect(duo.steps.map((s) => s.id)).not.toContain('owl--rival');
    const fr = await setup.resolve(slug, { players: 2, expansions: ['lost-ruins-of-arnak-twisted-paths-2025'], choices: { board: ['spider'] } }, 'fr');
    expect(fr.steps.find((s) => s.id === 'spider--dark-tablets')!.title).toBe('Réserve de tablettes sombres');
  });

  it('does not graft anything for a plain pick', async () => {
    const r = await setup.resolve(slug, { players: 2, choices: { board: ['bird'], temple: ['printed'] } });
    expect(r.modules).toEqual([]);
    expect(r.steps.some((s) => s.module)).toBe(false);
  });

  it('rejects an out-of-range player count', async () => {
    await expect(setup.resolve(slug, { players: 6 })).rejects.toThrow(/1 to 4 players/);
  });

  it('widens the player count with a selected expansion declaring players (BLK-060)', async () => {
    const everdell = 'everdell-2018';
    const r = await setup.resolve(everdell, { players: 6, expansions: ['everdell-bellfaire-2019'] });
    expect(r.players).toBe(6);
    await expect(setup.resolve(everdell, { players: 6 })).rejects.toThrow(/1 to 4 players/);
    await expect(setup.resolve(everdell, { players: 7, expansions: ['everdell-bellfaire-2019'] })).rejects.toThrow(/1 to 6 players/);
  });

  it('reads the player count and the expansions from the database, not from game.yml', async () => {
    const library = new LibraryService(new MemoryLibraryStore(), {} as BggClient, games, new PopularityService(new MemoryPopularityStore()));
    const db = new SetupService(games, library);
    // Not seeded yet: unknown to the app
    await expect(db.resolve(slug, { players: 2 })).rejects.toMatchObject({ key: 'gameNotFound' });
    await library.syncCatalog(games.all());
    const store = (library as unknown as { store: MemoryLibraryStore }).store;
    const [row] = await store.findGames({ slugs: [slug] });
    await store.upsertGames([{ ...row, maxPlayers: 6, catalog: { ...row.catalog!, expansions: [] } }]);
    expect((await db.resolve(slug, { players: 6 })).steps.length).toBeGreaterThan(0);
    await expect(db.resolve(slug, { players: 2, expansions: ['lost-ruins-of-arnak-twisted-paths-2025'] })).rejects.toMatchObject({ key: 'unknownExpansions' });
  });
});

describe('SetupService — player choices (Lost Ruins of Arnak)', () => {
  const games = new GamesService();
  games.reload();
  const setup = new SetupService(games, seededLibrary(games));
  const slug = 'lost-ruins-of-arnak-2020';
  const base = { players: 3, expansions: ['lost-ruins-of-arnak-expedition-leaders-2021'], seed: 1 };
  const leaders = (r: Awaited<ReturnType<SetupService['resolve']>>) => r.steps.find((s) => s.id === 'leaders')!;

  it('keeps the same draw when nothing is chosen', async () => {
    const a = await setup.resolve(slug, base);
    const b = await setup.resolve(slug, { ...base, choices: {} });
    expect(b).toEqual(a);
    expect(leaders(a).chosen).toBeUndefined();
  });

  it('honours choices and draws the free slots at random', async () => {
    const r = await setup.resolve(slug, { ...base, choices: { leaders: [null, 'mystic'], board: ['snake'] } });
    const step = leaders(r);
    expect(step.picksByPlayer![1][0].id).toBe('mystic');
    expect(step.chosen).toEqual([false, true, false]);
    expect(new Set(step.picks!.map((p) => p.id)).size).toBe(3);
    expect(r.steps.find((s) => s.id === 'board')!.picks![0].id).toBe('snake');
  });

  it('rejects an item from an expansion not played, or chosen twice', async () => {
    await expect(setup.resolve(slug, { ...base, choices: { leaders: ['mechanic'] } })).rejects.toThrow(
      /not one of the available choices/,
    );
    await expect(setup.resolve(slug, { ...base, choices: { leaders: ['mystic', 'mystic'] } })).rejects.toThrow(
      /more than once/,
    );
  });
});

describe('SetupService (Dune: Imperium – Uprising, expansion content as optional modules)', () => {
  const games = new GamesService();
  games.reload();
  const setup = new SetupService(games, seededLibrary(games));
  const slug = 'dune-imperium-uprising-2023';
  const all = ['dune-imperium-rise-of-ix-2022', 'dune-imperium-immortality-2022', 'dune-imperium-bloodlines-2025'];
  const ids = (r: { steps: { id: string }[] }) => r.steps.map((s) => s.id);

  it("grafts an expansion's core module only when it is chosen, after the steps named by `after`", async () => {
    const on = await setup.resolve(slug, {
      players: 1,
      expansions: all,
      seed: 1,
      choices: { 'tech-tiles-choice': ['tech-tiles'], 'bene-tleilax-choice': ['bene-tleilax'] },
    });
    expect(on.modules).toEqual(expect.arrayContaining(['tech-tiles', 'bene-tleilax']));
    expect(ids(on).indexOf('tech-tiles--setup')).toBe(ids(on).indexOf('conflict-deck') + 1);
    expect(ids(on).indexOf('tech-tiles--rivals')).toBe(ids(on).indexOf('rivals') + 1);
    const off = await setup.resolve(slug, {
      players: 1,
      expansions: all,
      seed: 1,
      choices: { 'tech-tiles-choice': ['no-tech-tiles'], 'bene-tleilax-choice': ['no-bene-tleilax'] },
    });
    expect(off.modules).not.toContain('tech-tiles');
    expect(ids(off)).not.toContain('tech-tiles--setup');
  });

  it('offers the Tech Module without the Sardaukar Commanders', async () => {
    const r = await setup.resolve(slug, {
      players: 4,
      expansions: ['dune-imperium-bloodlines-2025'],
      seed: 1,
      choices: { 'sardaukar-commanders-choice': ['no-sardaukar-commanders'], 'tech-module-choice': ['tech-module'] },
    });
    expect(r.modules).toEqual(['tech-module']);
    expect(ids(r)).toContain('tech-module--embassy');
    expect(ids(r)).not.toContain('sardaukar-commanders--setup');
  });

  it('ties steps needing core content to its module (`picked`), not to the expansion', async () => {
    const base = { players: 3, expansions: all, seed: 1 };
    const withIx = await setup.resolve(slug, {
      ...base,
      choices: { 'choam-module': ['choam'], 'tech-tiles-choice': ['tech-tiles'], 'tech-module-choice': ['tech-module'] },
    });
    expect(ids(withIx)).toEqual(expect.arrayContaining(['choam--ix-contracts', 'tech-module--with-rise-of-ix']));
    const withoutIx = await setup.resolve(slug, {
      ...base,
      choices: { 'choam-module': ['choam'], 'tech-tiles-choice': ['no-tech-tiles'], 'tech-module-choice': ['tech-module'] },
    });
    expect(ids(withoutIx)).not.toContain('choam--ix-contracts');
    expect(ids(withoutIx)).not.toContain('tech-module--with-rise-of-ix');
  });

  it('translates the module steps and lists their rules under the module id', async () => {
    const r = await setup.resolve(slug, { players: 4, expansions: all, seed: 1, choices: { 'bene-tleilax-choice': ['bene-tleilax'] } }, 'fr');
    expect(r.steps.find((s) => s.id === 'bene-tleilax--setup')!.title).toBe('Immortalité');
    const rules = games.get(slug).rules;
    expect(rules.some((x) => x.module === 'sardaukar-commanders')).toBe(true);
    expect(rules.some((x) => !x.module && /rise of ix/i.test(x.title))).toBe(false);
  });
});

describe('SetupService — setup filters (Spirit Island spirit complexity)', () => {
  const games = new GamesService();
  games.reload();
  const setup = new SetupService(games, seededLibrary(games));
  const slug = 'spirit-island-2017';
  const je = ['spirit-island-jagged-earth-2020'];
  const spirits = async (req: Parameters<SetupService['resolve']>[1]) =>
    (await setup.resolve(slug, req)).steps.find((s) => s.id === 'spirits')!.picks!;
  const tag = (id: string) => games.get(slug).setup!.pools.spirits.find((i) => i.id === id)!.tags;

  it('only draws spirits tagged with a selected option', async () => {
    for (const seed of [1, 2, 3]) {
      const picks = await spirits({ players: 4, expansions: je, seed, filters: { 'spirit-complexity': ['low'] } });
      expect(picks.every((p) => p.tags?.includes('low'))).toBe(true);
    }
  });

  it('treats an empty selection as no filter', async () => {
    const a = await spirits({ players: 3, expansions: je, seed: 9, filters: { 'spirit-complexity': [] } });
    const b = await spirits({ players: 3, expansions: je, seed: 9 });
    expect(a).toEqual(b);
  });

  it('lets explicit choices bypass the filter', async () => {
    const picks = await spirits({
      players: 2,
      expansions: je,
      seed: 4,
      choices: { spirits: ['starlight-seeks-its-form', null] },
      filters: { 'spirit-complexity': ['low'] },
    });
    expect(picks[0].id).toBe('starlight-seeks-its-form');
    expect(tag(picks[1].id)).toEqual(['low']);
  });

  it('lets a player take several spirits (`maxPerPlayer`), grouped by player', async () => {
    const r = await setup.resolve(slug, { players: 2, seed: 5, counts: { spirits: [2, 9] }, choices: { spirits: [null, 'river-surges-in-sunlight'] } });
    const step = r.steps.find((s) => s.id === 'spirits')!;
    // 9 is capped at maxPerPlayer (2)
    expect(step.picksByPlayer!.map((p) => p.length)).toEqual([2, 2]);
    expect(step.picksByPlayer![0][1].id).toBe('river-surges-in-sunlight');
    expect(new Set(step.picks!.map((p) => p.id)).size).toBe(4);
  });

  it('counts Spirits, not players, for the solo and 5-6 Spirits steps (`pickCount`)', async () => {
    const ids = async (players: number, counts: number[]) =>
      (await setup.resolve(slug, { players, expansions: je, seed: 1, counts: { spirits: counts } })).steps.map((s) => s.id);
    expect(await ids(1, [1])).toContain('solo');
    expect(await ids(1, [2])).not.toContain('solo');
    expect(await ids(3, [2, 2, 1])).toContain('large-island');
    expect(await ids(4, [1, 1, 1, 1])).not.toContain('large-island');
  });

  it('rejects a filtered pool too small for the draw', async () => {
    await expect(spirits({ players: 4, expansions: je, filters: { 'spirit-complexity': ['very-high'] } })).rejects.toMatchObject({ key: 'poolTooSmall' });
  });

  it('keeps items with none of the filter options drawable', async () => {
    // This suite's own GamesService: strip one spirit's tags (in-memory only)
    const starlight = games.get(slug).setup!.pools.spirits.find((i) => i.id === 'starlight-seeks-its-form')!;
    starlight.tags = undefined;
    // Very high in Jagged Earth: Fractured Days (tagged) + Starlight (now untagged)
    const picks = await spirits({ players: 2, expansions: je, filters: { 'spirit-complexity': ['very-high'] } });
    expect(picks.map((p) => p.id).sort()).toEqual(['fractured-days-split-the-sky', 'starlight-seeks-its-form']);
  });
});

describe('SetupService — difficulty (Spirit Island adversary levels)', () => {
  const games = new GamesService();
  games.reload();
  const setup = new SetupService(games, seededLibrary(games));
  const slug = 'spirit-island-2017';
  const picks = (r: { steps: { picks?: { id: string; level?: number; levels?: number[]; difficulty?: number }[] }[] }) =>
    r.steps.flatMap((s) => s.picks ?? []);

  it('draws a level for an item with levels and reports the total difficulty', async () => {
    const r = await setup.resolve(slug, { players: 2, seed: 11, choices: { adversary: ['england'] } });
    const england = picks(r).find((p) => p.id === 'england')!;
    expect(england.level).toBeGreaterThanOrEqual(0);
    expect(england.level).toBeLessThanOrEqual(6);
    const total = picks(r).reduce((sum, p) => sum + ((p.levels ? p.levels[p.level!] : p.difficulty) ?? 0), 0);
    expect(r.difficulty).toBe(total);
  });

  it('redraws until the total fits the range, keeping explicit choices', async () => {
    for (const seed of [1, 2, 3]) {
      const r = await setup.resolve(slug, { players: 2, seed, choices: { adversary: ['sweden'] }, difficulty: { min: 6, max: 7 } });
      expect(r.difficulty).toBeGreaterThanOrEqual(6);
      expect(r.difficulty).toBeLessThanOrEqual(7);
      expect(picks(r).find((p) => p.id === 'sweden')).toBeDefined();
    }
  });

  it('is reproducible with the same seed and range', async () => {
    const req = { players: 3, seed: 5, difficulty: { min: 4, max: 8 } };
    expect(await setup.resolve(slug, req)).toEqual(await setup.resolve(slug, req));
  });

  it('rejects a range no setup can reach', async () => {
    await expect(setup.resolve(slug, { players: 2, difficulty: { min: 30, max: 32 } })).rejects.toMatchObject({ key: 'difficultyOutOfRange' });
  });

  it('reports no difficulty for a game without difficulties, and ignores the range there', async () => {
    const r = await setup.resolve('lost-ruins-of-arnak-2020', { players: 2, difficulty: { min: 30 } });
    expect(r.difficulty).toBeUndefined();
  });
});

describe('SetupService — investigator limit (Arkham Horror LCG revised core set)', () => {
  const games = new GamesService();
  games.reload();
  const setup = new SetupService(games, seededLibrary(games));
  const ids = async (players: number, counts: number[]) =>
    (await setup.resolve('arkham-horror-the-card-game-revised-core-set-2021', { players, seed: 1, counts: { investigators: counts } })).steps.map((s) => s.id);

  it('warns past 4 investigators, counting a player with two', async () => {
    expect(await ids(4, [1, 1, 1, 1])).not.toContain('investigator-limit');
    expect(await ids(3, [2, 2, 1])).toContain('investigator-limit');
  });
});
