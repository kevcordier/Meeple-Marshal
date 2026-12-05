import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bggUrl, formatReleased, humanizeTag, parseBggId, parseReleased } from '@meeple-marshal/shared';
import { gameSlugError, gameYml } from './games.schemas.js';
import { GamesService } from './games.service.js';
import { servedDetail, servedList } from '../../test/served.js';

const BASE = { name: 'Test Game', players: { min: 1, max: 4 }, duration: { min: 30, max: 60 } };
const GAME_YML = 'name: Test Game\nplayers: { min: 1, max: 4 }\nduration: { min: 30, max: 60 }\n';

// The helpers live in @meeple-marshal/shared (used by the web too); they are tested here, where the test runner is.
describe('parseReleased', () => {
  it('accepts year, year-month and full dates', () => {
    expect(parseReleased('2020')).toEqual({ year: 2020, month: undefined, day: undefined });
    expect(parseReleased('2020-10')).toEqual({ year: 2020, month: 10, day: undefined });
    expect(parseReleased('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
  });

  it.each(['20', '2020-1', '2020-13', '2020-00', '2023-02-29', '2020-04-31', '2020/10', 'October 2020', ''])(
    'rejects %j',
    (value) => expect(parseReleased(value)).toBeUndefined(),
  );
});

describe('formatReleased', () => {
  it('shows only the year for a year-only date', () => {
    expect(formatReleased('2020', 'fr')).toBe('2020');
  });

  it('shows month and year in the UI locale', () => {
    expect(formatReleased('2020-10', 'en')).toBe('October 2020');
    expect(formatReleased('2020-10', 'fr')).toBe('octobre 2020');
    expect(formatReleased('2020-10', 'de')).toBe('Oktober 2020');
    expect(formatReleased('2020-10', 'es')).toMatch(/octubre.*2020/);
  });

  it('shows a full date without time-zone drift', () => {
    expect(formatReleased('2020-10-01', 'en')).toBe('October 1, 2020');
    expect(formatReleased('2020-10-01', 'fr')).toBe('1 octobre 2020');
  });

  it('returns invalid input unchanged', () => {
    expect(formatReleased('soon', 'en')).toBe('soon');
  });
});

describe('humanizeTag', () => {
  it('turns a kebab-case id into words', () => {
    expect(humanizeTag('push-your-luck')).toBe('Push your luck');
    expect(humanizeTag('sci-fi')).toBe('Sci fi');
    expect(humanizeTag('dice')).toBe('Dice');
  });
});

describe('bggUrl', () => {
  it('builds the BoardGameGeek page of an id', () => {
    expect(bggUrl(312484)).toBe('https://boardgamegeek.com/boardgame/312484');
  });
});

describe('parseBggId', () => {
  it('reads a bare id or the id of a BGG game or expansion URL', () => {
    expect(parseBggId(' 230802 ')).toBe(230802);
    expect(parseBggId('https://boardgamegeek.com/boardgame/230802/azul')).toBe(230802);
    expect(parseBggId('boardgamegeek.com/boardgameexpansion/12345/foo?x=1')).toBe(12345);
  });

  it('rejects anything else', () => {
    for (const bad of ['', '0', '-3', '1.5', 'azul', 'https://boardgamegeek.com/user/kevin', '99999999999999999999'])
      expect(parseBggId(bad)).toBeUndefined();
  });
});

describe('gameYml facts fields', () => {
  it('defaults credits and tags to empty lists', () => {
    const meta = gameYml.parse(BASE);
    expect(meta).toMatchObject({ designers: [], developers: [], artists: [], publishers: [], tags: [] });
    expect(meta.released).toBeUndefined();
  });

  it('accepts a bare YAML year and keeps it as a string', () => {
    expect(gameYml.parse({ ...BASE, released: 2020 }).released).toBe('2020');
  });

  it.each(['2020', '2020-10', '2020-10-01'])('accepts released %j', (released) => {
    expect(gameYml.parse({ ...BASE, released }).released).toBe(released);
  });

  it.each(['2020-13', 'Q4 2020', 20])('rejects released %j', (released) => {
    expect(gameYml.safeParse({ ...BASE, released }).success).toBe(false);
  });

  it('reads the relations to other games by slug or BGG id', () => {
    expect(gameYml.parse(BASE).relations).toEqual([]);
    const meta = gameYml.parse({
      ...BASE,
      relations: [
        { type: 'sequel', slug: 'first-game-2010' },
        { type: 'reimplementation', bggId: 28720 },
      ],
    });
    expect(meta.relations).toEqual([
      { type: 'sequel', slug: 'first-game-2010', bggId: undefined },
      { type: 'reimplementation', slug: undefined, bggId: 28720 },
    ]);
  });

  it.each([[{ type: 'sequel' }], [{ type: 'prequel', slug: 'a-2000' }], [{ type: 'sequel', slug: 'Not An Id' }]])(
    'rejects the relation %j',
    (relation) => {
      expect(gameYml.safeParse({ ...BASE, relations: [relation] }).success).toBe(false);
    },
  );

  it('rejects tags that are not kebab-case ids and removes duplicates', () => {
    expect(gameYml.safeParse({ ...BASE, tags: ['Worker Placement'] }).success).toBe(false);
    expect(gameYml.parse({ ...BASE, tags: ['dice', 'dice', 'family'] }).tags).toEqual(['dice', 'family']);
  });

  it('accepts an absolute website URL, null or nothing', () => {
    expect(gameYml.parse({ ...BASE, website: 'https://example.com/game' }).website).toBe('https://example.com/game');
    expect(gameYml.parse({ ...BASE, website: null }).website).toBeNull();
    expect(gameYml.parse(BASE).website).toBeUndefined();
  });

  it.each(['light', 'medium', 'hard'])('accepts complexity %j', (complexity) => {
    expect(gameYml.parse({ ...BASE, complexity }).complexity).toBe(complexity);
  });

  it.each(['easy', 'Medium', 3, ''])('rejects complexity %j', (complexity) => {
    expect(gameYml.safeParse({ ...BASE, complexity }).success).toBe(false);
  });

  it.each(['example.com/game', 'not a url', '/products/game', 'javascript:alert(1)', 'ftp://example.com/game', 42])('rejects website %j', (website) => {
    expect(gameYml.safeParse({ ...BASE, website }).success).toBe(false);
  });
});

describe('gameSlugError', () => {
  it.each([
    ['lost-ruins-of-arnak-2020', '2020'],
    ['7-wonders-2010', '2010-09'],
    ['a-2024', '2024-02-29'],
  ])('accepts %j released %j', (slug, released) => {
    expect(gameSlugError(slug, released)).toBeUndefined();
  });

  it.each([
    ['lost-ruins-of-arnak', '2020'], // no year
    ['Lost-Ruins-2020', '2020'], // not kebab-case
    ['lost--ruins-2020', '2020'],
    ['2020', '2020'], // year only
    ['arnak-20', '2020'],
    ['arnak-2021', '2020-10'], // year mismatch
    ['arnak-2020', undefined], // released missing
  ])('rejects %j released %j', (slug, released) => {
    expect(gameSlugError(slug, released)).toBeTypeOf('string');
  });
});

describe('GamesService game facts', () => {
  let dir: string;
  let games: GamesService;

  const addGame = (slug: string, extra: string) => {
    mkdirSync(join(dir, slug));
    writeFileSync(join(dir, slug, 'game.yml'), GAME_YML + extra);
  };

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'mm-facts-'));
    addGame(
      'with-facts-2020',
      [
        'released: 2020-10', // unquoted: the YAML core schema keeps it a string
        'designers: [Ann Example, Bob Example]',
        'developers: [Dev Example]',
        'artists: [Art Example]',
        'publishers: [Pub Example]',
        'tags: [worker-placement, deck-building]',
        'website: https://example.com/with-facts',
        'bggId: 312484',
        'complexity: medium',
        '',
      ].join('\n'),
    );
    mkdirSync(join(dir, 'with-facts-2020', 'i18n'));
    writeFileSync(join(dir, 'with-facts-2020', 'i18n', 'fr.yml'), 'website: https://example.fr/avec-faits\n');
    addGame('bare-year-2019', 'released: 2019\n');
    addGame('bad-date-2020', 'released: 2020-13-01\n');
    addGame('no-year', 'released: 2020\n');
    addGame('wrong-year-2021', 'released: 2020-10\n');
    addGame('no-released-2020', '');
    addGame('bad-complexity-2020', 'released: 2020\ncomplexity: extreme\n');
    addGame('bad-website-2020', 'released: 2020\nwebsite: example.com\n');
    games = new GamesService(dir);
    games.reload();
  });

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('puts released and tags in the summary, credits in the detail, in every locale', () => {
    for (const locale of ['en', 'fr', 'de', 'es'] as const) {
      expect(servedList(games, locale).find((g) => g.slug === 'with-facts-2020')).toMatchObject({
        released: '2020-10',
        tags: ['worker-placement', 'deck-building'],
      });
      expect(servedDetail(games, 'with-facts-2020', locale)).toMatchObject({
        designers: ['Ann Example', 'Bob Example'],
        developers: ['Dev Example'],
        artists: ['Art Example'],
        publishers: ['Pub Example'],
      });
    }
    expect(servedList(games).find((g) => g.slug === 'with-facts-2020')).not.toHaveProperty('designers');
  });

  it('exposes the website, overridden by a translation when it has one', () => {
    expect(servedDetail(games, 'with-facts-2020', 'en').website).toBe('https://example.com/with-facts');
    expect(servedDetail(games, 'with-facts-2020', 'de').website).toBe('https://example.com/with-facts');
    expect(servedDetail(games, 'with-facts-2020', 'fr').website).toBe('https://example.fr/avec-faits');
    expect(servedDetail(games, 'bare-year-2019').website).toBeUndefined();
  });

  it('exposes the complexity and the BGG link in every locale, hidden when absent', () => {
    for (const locale of ['en', 'fr', 'de', 'es'] as const) {
      expect(servedDetail(games, 'with-facts-2020', locale)).toMatchObject({
        complexity: 'medium',
        bggUrl: 'https://boardgamegeek.com/boardgame/312484',
      });
    }
    const bare = servedDetail(games, 'bare-year-2019');
    expect(bare.complexity).toBeUndefined();
    expect(bare.bggUrl).toBeUndefined();
  });

  it('skips a game with an invalid complexity', () => {
    expect(games.all().has('bad-complexity-2020')).toBe(false);
  });

  it('skips a game with an invalid website URL', () => {
    expect(games.all().has('bad-website-2020')).toBe(false);
  });

  it('reads a bare year', () => {
    expect(servedDetail(games, 'bare-year-2019')).toMatchObject({ released: '2019', tags: [], designers: [], publishers: [] });
  });

  it('skips a game with an invalid release date', () => {
    expect(games.all().has('bad-date-2020')).toBe(false);
  });

  it('skips a game whose slug breaks the <name>-<year> convention', () => {
    expect([...games.all().keys()].sort()).toEqual(['bare-year-2019', 'with-facts-2020']);
  });
});
