import { GamesService } from '../games/games.service.js';
import { SetupService } from './setup.service.js';

describe('SetupService (Lost Ruins of Arnak)', () => {
  const games = new GamesService();
  games.reload();
  const setup = new SetupService(games);
  const slug = 'lost-ruins-of-arnak-2020';

  it('filters steps by player count and expansions', () => {
    const r = setup.resolve(slug, { players: 3, expansions: [] });
    const ids = r.steps.map((s) => s.id);
    expect(ids).not.toContain('twisted-paths');
    expect(ids).not.toContain('leaders');
    expect(ids).not.toContain('solo');
    expect(r.steps.find((s) => s.id === 'research')!.text).toContain('3 tile(s)');
  });

  it('draws one leader per player among the owned expansions', () => {
    const r = setup.resolve(slug, { players: 4, expansions: ['expedition-leaders'], seed: 42 });
    const leaders = r.steps.find((s) => s.id === 'leaders')!;
    expect(leaders.picksByPlayer).toHaveLength(4);
    expect(leaders.picks!.every((p) => p.expansion === 'expedition-leaders')).toBe(true);
    expect(new Set(leaders.picks!.map((p) => p.id)).size).toBe(4);
  });

  it('is reproducible with the same seed', () => {
    const a = setup.resolve(slug, { players: 2, seed: 7 });
    const b = setup.resolve(slug, { players: 2, seed: 7 });
    expect(a).toEqual(b);
  });

  it('draws a temple only for the main board', () => {
    const exp = ['expedition-leaders', 'missing-expedition', 'twisted-paths'];
    const temple = (board: string) =>
      setup.resolve(slug, { players: 2, expansions: exp, seed: 3, choices: { board: [board] } }).steps.find((s) => s.id === 'temple');
    expect(temple('bird')!.picks).toHaveLength(1);
    expect(temple('snake')).toBeDefined();
    expect(temple('owl')).toBeUndefined();
    expect(temple('spider')).toBeUndefined();
  });

  it('lets players pick the temple module', () => {
    const r = setup.resolve(slug, {
      players: 2,
      expansions: ['missing-expedition'],
      choices: { board: ['bird'], temple: ['waterfall'] },
    });
    expect(r.steps.find((s) => s.id === 'temple')!.picks![0].id).toBe('waterfall');
  });

  it('grafts the steps of a drawn module where they belong', () => {
    const r = setup.resolve(slug, {
      players: 3,
      expansions: ['missing-expedition'],
      seed: 5,
      choices: { board: ['snake'], temple: ['waterfall'] },
    });
    const ids = r.steps.map((s) => s.id);
    expect(r.modules).toEqual(['waterfall']);
    // sans `after` : juste après l'étape qui a tiré le module ; avec `after: sites` : après les sites
    expect(ids.indexOf('waterfall--cataracts')).toBe(ids.indexOf('temple') + 1);
    expect(ids.indexOf('waterfall--hidden-site')).toBe(ids.indexOf('sites') + 1);
    const hidden = r.steps.find((s) => s.id === 'waterfall--hidden-site')!;
    expect(hidden.module).toBe('waterfall');
    expect(hidden.text).toContain('3 random level site(s)');
  });

  it('applies module step conditions and translations', () => {
    const solo = setup.resolve(slug, { players: 1, expansions: ['twisted-paths'], choices: { board: ['owl'] } });
    const ids = solo.steps.map((s) => s.id);
    expect(ids).toContain('owl--rival');
    expect(ids.indexOf('owl--rival')).toBe(ids.indexOf('solo') + 1);
    const duo = setup.resolve(slug, { players: 2, expansions: ['twisted-paths'], choices: { board: ['owl'] } });
    expect(duo.steps.map((s) => s.id)).not.toContain('owl--rival');
    const fr = setup.resolve(slug, { players: 2, expansions: ['twisted-paths'], choices: { board: ['spider'] } }, 'fr');
    expect(fr.steps.find((s) => s.id === 'spider--dark-tablets')!.title).toBe('Réserve de tablettes sombres');
  });

  it('does not graft anything for a plain pick', () => {
    const r = setup.resolve(slug, { players: 2, choices: { board: ['bird'], temple: ['printed'] } });
    expect(r.modules).toEqual([]);
    expect(r.steps.some((s) => s.module)).toBe(false);
  });

  it('rejects an out-of-range player count', () => {
    expect(() => setup.resolve(slug, { players: 6 })).toThrow(/1 to 4 players/);
  });
});

describe('SetupService — player choices (Lost Ruins of Arnak)', () => {
  const games = new GamesService();
  games.reload();
  const setup = new SetupService(games);
  const slug = 'lost-ruins-of-arnak-2020';
  const base = { players: 3, expansions: ['expedition-leaders'], seed: 1 };
  const leaders = (r: ReturnType<SetupService['resolve']>) => r.steps.find((s) => s.id === 'leaders')!;

  it('keeps the same draw when nothing is chosen', () => {
    const a = setup.resolve(slug, base);
    const b = setup.resolve(slug, { ...base, choices: {} });
    expect(b).toEqual(a);
    expect(leaders(a).chosen).toBeUndefined();
  });

  it('honours choices and draws the free slots at random', () => {
    const r = setup.resolve(slug, { ...base, choices: { leaders: [null, 'mystic'], board: ['snake'] } });
    const step = leaders(r);
    expect(step.picksByPlayer![1][0].id).toBe('mystic');
    expect(step.chosen).toEqual([false, true, false]);
    expect(new Set(step.picks!.map((p) => p.id)).size).toBe(3);
    expect(r.steps.find((s) => s.id === 'board')!.picks![0].id).toBe('snake');
  });

  it('rejects an item from an expansion not played, or chosen twice', () => {
    expect(() => setup.resolve(slug, { ...base, choices: { leaders: ['mechanic'] } })).toThrow(
      /not one of the available choices/,
    );
    expect(() => setup.resolve(slug, { ...base, choices: { leaders: ['mystic', 'mystic'] } })).toThrow(
      /more than once/,
    );
  });
});

describe('SetupService (Dune: Imperium – Uprising, expansion content as optional modules)', () => {
  const games = new GamesService();
  games.reload();
  const setup = new SetupService(games);
  const slug = 'dune-imperium-uprising-2023';
  const all = ['rise-of-ix', 'immortality', 'bloodlines'];
  const ids = (r: { steps: { id: string }[] }) => r.steps.map((s) => s.id);

  it("grafts an expansion's core module only when it is chosen, after the steps named by `after`", () => {
    const on = setup.resolve(slug, {
      players: 1,
      expansions: all,
      seed: 1,
      choices: { 'tech-tiles-choice': ['tech-tiles'], 'bene-tleilax-choice': ['bene-tleilax'] },
    });
    expect(on.modules).toEqual(expect.arrayContaining(['tech-tiles', 'bene-tleilax']));
    expect(ids(on).indexOf('tech-tiles--setup')).toBe(ids(on).indexOf('conflict-deck') + 1);
    expect(ids(on).indexOf('tech-tiles--rivals')).toBe(ids(on).indexOf('rivals') + 1);
    const off = setup.resolve(slug, {
      players: 1,
      expansions: all,
      seed: 1,
      choices: { 'tech-tiles-choice': ['no-tech-tiles'], 'bene-tleilax-choice': ['no-bene-tleilax'] },
    });
    expect(off.modules).not.toContain('tech-tiles');
    expect(ids(off)).not.toContain('tech-tiles--setup');
  });

  it('offers the Tech Module without the Sardaukar Commanders', () => {
    const r = setup.resolve(slug, {
      players: 4,
      expansions: ['bloodlines'],
      seed: 1,
      choices: { 'sardaukar-commanders-choice': ['no-sardaukar-commanders'], 'tech-module-choice': ['tech-module'] },
    });
    expect(r.modules).toEqual(['tech-module']);
    expect(ids(r)).toContain('tech-module--embassy');
    expect(ids(r)).not.toContain('sardaukar-commanders--setup');
  });

  it('ties steps needing core content to its module (`picked`), not to the expansion', () => {
    const base = { players: 3, expansions: all, seed: 1 };
    const withIx = setup.resolve(slug, {
      ...base,
      choices: { 'choam-module': ['choam'], 'tech-tiles-choice': ['tech-tiles'], 'tech-module-choice': ['tech-module'] },
    });
    expect(ids(withIx)).toEqual(expect.arrayContaining(['choam--ix-contracts', 'tech-module--with-rise-of-ix']));
    const withoutIx = setup.resolve(slug, {
      ...base,
      choices: { 'choam-module': ['choam'], 'tech-tiles-choice': ['no-tech-tiles'], 'tech-module-choice': ['tech-module'] },
    });
    expect(ids(withoutIx)).not.toContain('choam--ix-contracts');
    expect(ids(withoutIx)).not.toContain('tech-module--with-rise-of-ix');
  });

  it('translates the module steps and lists their rules under the module id', () => {
    const r = setup.resolve(slug, { players: 4, expansions: all, seed: 1, choices: { 'bene-tleilax-choice': ['bene-tleilax'] } }, 'fr');
    expect(r.steps.find((s) => s.id === 'bene-tleilax--setup')!.title).toBe('Immortalité');
    const rules = games.get(slug).rules;
    expect(rules.some((x) => x.module === 'sardaukar-commanders')).toBe(true);
    expect(rules.some((x) => !x.module && /rise of ix/i.test(x.title))).toBe(false);
  });
});
