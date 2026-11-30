import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { COVER_FILES, detectCover, MAX_COVER_BYTES } from './cover.js';
import { GamesService } from './games.service.js';

const GAME_YML = 'name: Test Game\nreleased: 2020\nplayers: { min: 1, max: 4 }\nduration: { min: 30, max: 60 }\n';

describe('detectCover', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'ubc-cover-'));
  });

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('returns undefined when the game has no cover', () => {
    expect(detectCover(dir)).toBeUndefined();
  });

  it.each(Object.entries(COVER_FILES))('detects %s as %s', (file, mime) => {
    writeFileSync(join(dir, file), Buffer.alloc(10));
    expect(detectCover(dir)).toEqual({ path: join(dir, file), mime, size: 10 });
  });

  it('rejects several cover files', () => {
    writeFileSync(join(dir, 'cover.webp'), Buffer.alloc(10));
    writeFileSync(join(dir, 'cover.png'), Buffer.alloc(10));
    expect(() => detectCover(dir)).toThrow(/several cover images/);
  });

  it('rejects a cover larger than the limit, accepts one exactly at the limit', () => {
    writeFileSync(join(dir, 'cover.jpg'), Buffer.alloc(MAX_COVER_BYTES));
    expect(detectCover(dir)?.size).toBe(MAX_COVER_BYTES);
    writeFileSync(join(dir, 'cover.jpg'), Buffer.alloc(MAX_COVER_BYTES + 1));
    expect(() => detectCover(dir)).toThrow(/limit/);
  });

  it('rejects a directory named like a cover', () => {
    mkdirSync(join(dir, 'cover.png'));
    expect(() => detectCover(dir)).toThrow(/not a file/);
  });

  it('ignores other image names', () => {
    writeFileSync(join(dir, 'cover.gif'), Buffer.alloc(10));
    writeFileSync(join(dir, 'box.webp'), Buffer.alloc(10));
    expect(detectCover(dir)).toBeUndefined();
  });
});

describe('GamesService cover loading', () => {
  let dir: string;
  let games: GamesService;

  const addGame = (slug: string, yml = GAME_YML, files: Record<string, Buffer> = {}) => {
    mkdirSync(join(dir, slug));
    writeFileSync(join(dir, slug, 'game.yml'), yml);
    for (const [name, data] of Object.entries(files)) writeFileSync(join(dir, slug, name), data);
  };

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'ubc-cover-games-'));
    addGame('with-cover-2020', `${GAME_YML}coverCredit: Box art © Test Publisher\n`, { 'cover.webp': Buffer.alloc(20) });
    addGame('without-cover-2020');
    addGame('two-covers-2020', GAME_YML, { 'cover.jpg': Buffer.alloc(5), 'cover.png': Buffer.alloc(5) });
    games = new GamesService(dir);
    games.reload();
  });

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('exposes hasCover and coverCredit in the summary, for every locale', () => {
    for (const locale of ['en', 'fr', 'de', 'es'] as const) {
      const summary = games.list(locale).find((g) => g.slug === 'with-cover-2020');
      expect(summary).toMatchObject({ hasCover: true, coverCredit: 'Box art © Test Publisher' });
    }
    expect(games.get('with-cover-2020').cover).toEqual({
      path: join(dir, 'with-cover-2020', 'cover.webp'),
      mime: 'image/webp',
      size: 20,
    });
  });

  it('reports hasCover false and no credit when there is no cover', () => {
    const summary = games.list().find((g) => g.slug === 'without-cover-2020');
    expect(summary?.hasCover).toBe(false);
    expect(summary?.coverCredit).toBeUndefined();
    expect(games.get('without-cover-2020').cover).toBeUndefined();
  });

  it('skips a game with several cover files without blocking the others', () => {
    expect([...games.all().keys()].sort()).toEqual(['with-cover-2020', 'without-cover-2020']);
  });
});
