import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { conditionExpansions, matches } from '@ubc/shared';
import { SetupService } from '../setup/setup.service.js';
import { GamesService, undeclaredExpansions } from './games.service.js';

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

describe('GamesService — expansion ids used by the content are declared in game.yml', () => {
  let dir: string;
  let games: GamesService;

  const GAME_YML =
    'name: Test Game\nreleased: 2020\nplayers: { min: 1, max: 4 }\nduration: { min: 30, max: 60 }\n' +
    'expansions:\n  - { id: exp-a, name: A }\n  - { id: exp-b, name: B }\n';
  const addGame = (slug: string, files: Record<string, string>) => {
    mkdirSync(join(dir, slug));
    writeFileSync(join(dir, slug, 'game.yml'), GAME_YML);
    for (const [name, data] of Object.entries(files)) writeFileSync(join(dir, slug, name), data);
  };
  const loaded = (slug: string) => games.list().some((g) => g.slug === slug);

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'ubc-conditions-'));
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
    addGame('empty-list-2020', {
      'setup.yml': 'steps:\n  - { id: tokens, title: Tokens, text: Add tokens., when: { expansion: [] } }\n',
    });
    games = new GamesService(dir);
    games.reload();
  });

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('loads a game whose list ids are all declared, and resolves the step with any of them', () => {
    expect(loaded('any-of-2020')).toBe(true);
    const setup = new SetupService(games);
    const ids = (expansions: string[]) => setup.resolve('any-of-2020', { players: 2, expansions }).steps.map((s) => s.id);
    expect(ids(['exp-a'])).toContain('tokens');
    expect(ids(['exp-b'])).toContain('tokens');
    expect(ids([])).not.toContain('tokens');
  });

  it('rejects an undeclared id inside a list, in setup.yml and play.yml', () => {
    expect(loaded('setup-typo-2020')).toBe(false);
    expect(loaded('play-typo-2020')).toBe(false);
  });

  it('rejects an undeclared expansion on a pool item', () => {
    expect(loaded('pool-typo-2020')).toBe(false);
  });

  it('rejects an empty list', () => {
    expect(loaded('empty-list-2020')).toBe(false);
  });
});
