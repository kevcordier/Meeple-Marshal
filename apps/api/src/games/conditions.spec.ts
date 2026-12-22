import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { conditionExpansions, excludedExpansions, matches, playerRange } from '@meeple-marshal/shared';
import { SetupService } from '../setup/setup.service.js';
import { GamesService, undeclaredExpansions } from './games.service.js';
import { seededLibrary, servedList } from '../../test/served.js';

describe('playerRange — selected expansions widen the player counts', () => {
  const game = {
    players: { min: 2, max: 5 },
    expansions: [
      { id: 'six', name: 'Six', players: { min: 2, max: 6 } },
      { id: 'solo', name: 'Solo', players: { min: 1, max: 4 } },
      { id: 'plain', name: 'Plain' },
    ],
  };
  it('keeps the base range without a selected expansion declaring players', () => {
    expect(playerRange(game, [])).toEqual({ min: 2, max: 5 });
    expect(playerRange(game, ['plain'])).toEqual({ min: 2, max: 5 });
  });
  it('takes the lowest min and the highest max of the selected ones', () => {
    expect(playerRange(game, ['six'])).toEqual({ min: 2, max: 6 });
    expect(playerRange(game, ['six', 'solo'])).toEqual({ min: 1, max: 6 });
  });
});

describe('when.pickCount — number of items an earlier step drew', () => {
  it('holds within the bounds (included), counts random slots, and treats a skipped step as 0', () => {
    const cond = { pickCount: { spirits: { min: 2, max: 3 } } };
    expect(matches(cond, 1, [], { spirits: ['a', null] })).toBe(true);
    expect(matches(cond, 1, [], { spirits: ['a', 'b', 'c'] })).toBe(true);
    expect(matches(cond, 1, [], { spirits: ['a'] })).toBe(false);
    expect(matches(cond, 1, [], { spirits: ['a', 'b', 'c', 'd'] })).toBe(false);
    expect(matches(cond, 1, [], { spirits: [] })).toBe(false);
    expect(matches(cond, 1, [], {})).toBe(true); // unknown step: not checked
  });
});

describe('when.expansion — single id or list (any of)', () => {
  it('matches a single id only when that expansion is in play', () => {
    expect(matches({ expansion: 'a' }, 2, ['a'])).toBe(true);
    expect(matches({ expansion: 'a' }, 2, ['b'])).toBe(false);
    expect(matches({ expansion: 'a' }, 2, [])).toBe(false);
  });

  it('matches a list when any of its expansions is in play, and not otherwise', () => {
    const cond = { expansion: ['a', 'b'] };
    expect(matches(cond, 2, ['a'])).toBe(true);
    expect(matches(cond, 2, ['b'])).toBe(true);
    expect(matches(cond, 2, ['a', 'b'])).toBe(true);
    expect(matches(cond, 2, ['c'])).toBe(false);
    expect(matches(cond, 2, [])).toBe(false);
  });

  it('still combines the list with the other fields', () => {
    expect(matches({ expansion: ['a', 'b'], players: { min: 3 } }, 2, ['a'])).toBe(false);
    expect(matches({ expansion: ['a', 'b'], players: { min: 3 } }, 3, ['b'])).toBe(true);
  });

  it('normalizes the condition to a list of ids', () => {
    expect(conditionExpansions(undefined)).toEqual([]);
    expect(conditionExpansions({})).toEqual([]);
    expect(conditionExpansions({ expansion: 'a' })).toEqual(['a']);
    expect(conditionExpansions({ expansion: ['a', 'b'] })).toEqual(['a', 'b']);
  });

  it('reports every undeclared id, each id of a list included', () => {
    expect(undeclaredExpansions(['a', 'b'], [['x', ['a']], ['y', ['b', 'a']]])).toEqual([]);
    expect(undeclaredExpansions(['a'], [['x', ['a', 'typo']], ['y', ['other']]])).toEqual(['x: typo', 'y: other']);
  });
});

describe('when.withoutExpansion — none of these expansions in play', () => {
  it('holds only when the excluded expansion is absent', () => {
    expect(matches({ withoutExpansion: 'a' }, 2, [])).toBe(true);
    expect(matches({ withoutExpansion: 'a' }, 2, ['b'])).toBe(true);
    expect(matches({ withoutExpansion: 'a' }, 2, ['a'])).toBe(false);
    expect(matches({ withoutExpansion: 'a' }, 2, ['a', 'b'])).toBe(false);
  });

  it('fails as soon as any expansion of a list is in play', () => {
    const cond = { withoutExpansion: ['a', 'b'] };
    expect(matches(cond, 2, [])).toBe(true);
    expect(matches(cond, 2, ['c'])).toBe(true);
    expect(matches(cond, 2, ['a'])).toBe(false);
    expect(matches(cond, 2, ['b'])).toBe(false);
  });

  it('combines with expansion and players (all must hold)', () => {
    const cond = { expansion: 'a', withoutExpansion: 'b', players: { max: 2 } };
    expect(matches(cond, 2, ['a'])).toBe(true);
    expect(matches(cond, 2, ['a', 'b'])).toBe(false);
    expect(matches(cond, 2, [])).toBe(false);
    expect(matches(cond, 3, ['a'])).toBe(false);
  });

  it('normalizes the excluded ids to a list, apart from the required ones', () => {
    expect(excludedExpansions(undefined)).toEqual([]);
    expect(excludedExpansions({ expansion: 'a' })).toEqual([]);
    expect(excludedExpansions({ withoutExpansion: 'b' })).toEqual(['b']);
    expect(excludedExpansions({ withoutExpansion: ['b', 'c'] })).toEqual(['b', 'c']);
    expect(conditionExpansions({ withoutExpansion: 'b' })).toEqual([]);
  });
});

describe('GamesService — expansion ids used by the content are declared in game.yml', () => {
  let dir: string;
  let games: GamesService;

  const GAME_YML =
    'name: Test Game\nreleased: 2020\nplayers: { min: 1, max: 4 }\nduration: { min: 30, max: 60 }\n' +
    'expansions:\n  - { slug: exp-a, name: A }\n  - { slug: exp-b, name: B }\n';
  const addGame = (slug: string, files: Record<string, string>) => {
    mkdirSync(join(dir, slug));
    writeFileSync(join(dir, slug, 'game.yml'), GAME_YML);
    for (const [name, data] of Object.entries(files)) writeFileSync(join(dir, slug, name), data);
  };
  const loaded = (slug: string) => servedList(games).some((g) => g.slug === slug);

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'mm-conditions-'));
    addGame('any-of-2020', {
      'setup.yml':
        'steps:\n' +
        '  - { id: board, title: Board, text: Place the board. }\n' +
        '  - { id: tokens, title: Tokens, text: Add tokens., when: { expansion: [exp-a, exp-b] } }\n',
      'play.yml': 'actions:\n  - { id: hunt, title: Hunt, text: Hunt., when: { expansion: [exp-a, exp-b] } }\n',
    });
    addGame('setup-typo-2020', {
      'setup.yml': 'steps:\n  - { id: tokens, title: Tokens, text: Add tokens., when: { expansion: [exp-a, exp-typo] } }\n',
    });
    addGame('play-typo-2020', {
      'play.yml': 'turn:\n  - { id: events, title: Events, text: Draw., when: { expansion: [exp-typo] } }\n',
    });
    addGame('pool-typo-2020', {
      'setup.yml':
        'pools:\n  heroes:\n    - { id: h1, name: Hero, expansion: exp-typo }\n' +
        'steps:\n  - { id: hero, title: Hero, text: Pick., choose: { pool: heroes } }\n',
    });
    addGame('without-2020', {
      'setup.yml':
        'steps:\n' +
        '  - { id: board, title: Board, text: Place the board. }\n' +
        '  - { id: classic, title: Classic, text: Base tokens., when: { withoutExpansion: [exp-a, exp-b] } }\n',
      'play.yml': 'turn:\n  - { id: events, title: Events, text: Draw., when: { withoutExpansion: exp-a } }\n',
      'automa.yml':
        'name: Rival\ncards:\n' +
        '  - { id: c1, title: C1, text: Act., when: { withoutExpansion: exp-a, players: { max: 1 } } }\n' +
        '  - { id: c2, title: C2, text: Shuffle., when: { players: { min: 2 } }, reshuffle: true }\n',
    });
    addGame('without-setup-typo-2020', {
      'setup.yml': 'steps:\n  - { id: tokens, title: Tokens, text: Add tokens., when: { withoutExpansion: [exp-a, exp-typo] } }\n',
    });
    addGame('without-play-typo-2020', {
      'play.yml': 'actions:\n  - { id: hunt, title: Hunt, text: Hunt., when: { withoutExpansion: exp-typo } }\n',
    });
    addGame('automa-when-typo-2020', {
      'automa.yml': 'name: Rival\ncards:\n  - { id: c1, title: C1, text: Act., when: { withoutExpansion: exp-typo } }\n',
    });
    addGame('automa-expansion-typo-2020', {
      'automa.yml': 'name: Rival\ncards:\n  - { id: c1, title: C1, text: Act., when: { expansion: [exp-typo] } }\n',
    });
    addGame('automa-picked-2020', {
      'automa.yml': 'name: Rival\ncards:\n  - { id: c1, title: C1, text: Act., when: { picked: { board: [b1] } } }\n',
    });
    addGame('empty-list-2020', {
      'setup.yml': 'steps:\n  - { id: tokens, title: Tokens, text: Add tokens., when: { expansion: [] } }\n',
    });
    const heroes = 'pools:\n  heroes:\n    - { id: h1, name: Hero, tags: [easy] }\nsteps:\n  - { id: hero, title: Hero, text: Pick., choose: { pool: heroes } }\n';
    addGame('filter-ok-2020', {
      'setup.yml': heroes + 'filters:\n  - { id: level, pool: heroes, label: Level, options: [{ id: easy, label: Easy }] }\n',
    });
    addGame('filter-pool-typo-2020', {
      'setup.yml': heroes + 'filters:\n  - { id: level, pool: villains, label: Level, options: [{ id: easy, label: Easy }] }\n',
    });
    addGame('filter-duplicate-option-2020', {
      'setup.yml': heroes + 'filters:\n  - { id: level, pool: heroes, label: Level, options: [{ id: easy, label: A }, { id: easy, label: B }] }\n',
    });
    addGame('automa-pick-count-2020', {
      'automa.yml': 'name: Rival\ncards:\n  - { id: c1, title: C1, text: Act., when: { pickCount: { hero: { min: 2 } } } }\n',
    });
    addGame('pick-count-ok-2020', {
      'setup.yml': heroes + '  - { id: big, title: Big, text: Big., when: { pickCount: { hero: { min: 2 } } } }\n',
    });
    addGame('pick-count-no-draw-2020', {
      'setup.yml': heroes + '  - { id: rest, title: Rest, text: Rest. }\n  - { id: big, title: Big, text: Big., when: { pickCount: { rest: { min: 1 } } } }\n',
    });
    addGame('pick-count-later-2020', {
      'setup.yml': 'pools:\n  heroes:\n    - { id: h1, name: Hero }\nsteps:\n  - { id: big, title: Big, text: Big., when: { pickCount: { hero: { min: 1 } } } }\n  - { id: hero, title: Hero, text: Pick., choose: { pool: heroes } }\n',
    });
    games = new GamesService(dir);
    games.reload();
  });

  it('loads `pickCount` on an earlier drawing step, and rejects it elsewhere or in an automa card', () => {
    expect(loaded('pick-count-ok-2020')).toBe(true);
    expect(loaded('pick-count-no-draw-2020')).toBe(false);
    expect(loaded('pick-count-later-2020')).toBe(false);
    expect(loaded('automa-pick-count-2020')).toBe(false);
  });

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('loads a game whose list ids are all declared, and resolves the step with any of them', async () => {
    expect(loaded('any-of-2020')).toBe(true);
    const setup = new SetupService(games, seededLibrary(games));
    const ids = async (expansions: string[]) =>
      (await setup.resolve('any-of-2020', { players: 2, expansions })).steps.map((s) => s.id);
    expect(await ids(['exp-a'])).toContain('tokens');
    expect(await ids(['exp-b'])).toContain('tokens');
    expect(await ids([])).not.toContain('tokens');
  });

  it('rejects an undeclared id inside a list, in setup.yml and play.yml', () => {
    expect(loaded('setup-typo-2020')).toBe(false);
    expect(loaded('play-typo-2020')).toBe(false);
  });

  it('rejects an undeclared expansion on a pool item', () => {
    expect(loaded('pool-typo-2020')).toBe(false);
  });

  it('loads withoutExpansion in setup, play and automa cards, and drops the step when an excluded one is in play', async () => {
    expect(loaded('without-2020')).toBe(true);
    const setup = new SetupService(games, seededLibrary(games));
    const ids = async (expansions: string[]) =>
      (await setup.resolve('without-2020', { players: 2, expansions })).steps.map((s) => s.id);
    expect(await ids([])).toContain('classic');
    expect(await ids(['exp-a'])).not.toContain('classic');
    expect(await ids(['exp-b'])).not.toContain('classic');
    const automa = games.get('without-2020', 'en').automa!;
    expect(automa.cards.map((c) => [c.id, c.when, c.reshuffle])).toEqual([
      ['c1', { withoutExpansion: 'exp-a', players: { max: 1 } }, undefined],
      ['c2', { players: { min: 2 } }, true],
    ]);
  });

  it('rejects an undeclared id in withoutExpansion, in setup.yml, play.yml and automa cards', () => {
    expect(loaded('without-setup-typo-2020')).toBe(false);
    expect(loaded('without-play-typo-2020')).toBe(false);
    expect(loaded('automa-when-typo-2020')).toBe(false);
    expect(loaded('automa-expansion-typo-2020')).toBe(false);
  });

  it('rejects `picked` in an automa card condition', () => {
    expect(loaded('automa-picked-2020')).toBe(false);
  });

  it('rejects an empty list', () => {
    expect(loaded('empty-list-2020')).toBe(false);
  });

  it('validates setup filters: known pool, distinct option ids', () => {
    expect(loaded('filter-ok-2020')).toBe(true);
    expect(loaded('filter-pool-typo-2020')).toBe(false);
    expect(loaded('filter-duplicate-option-2020')).toBe(false);
  });
});
