import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GamesService } from './games.service.js';
import { servedList } from '../../test/served.js';

const GAME_YML = 'name: Test Game\nreleased: 2020\nplayers: { min: 1, max: 4 }\nduration: { min: 30, max: 60 }\n';

describe('GamesService features', () => {
  let dir: string;
  let games: GamesService;

  const addGame = (slug: string, files: Record<string, string> = {}) => {
    mkdirSync(join(dir, slug));
    writeFileSync(join(dir, slug, 'game.yml'), GAME_YML);
    for (const [name, data] of Object.entries(files)) {
      mkdirSync(join(dir, slug, name, '..'), { recursive: true });
      writeFileSync(join(dir, slug, name), data);
    }
  };
  const features = (slug: string, locale?: 'en' | 'fr') => servedList(games, locale).find((g) => g.slug === slug)?.features;

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'ubc-features-'));
    addGame('bare-2020');
    addGame('full-2020', {
      'rules/01-rules.md': '# Rules\n\nPlay well.\n',
      'setup.yml': 'pools: {}\nsteps:\n  - { id: board, title: Board, text: Place the board. }\n',
      'play.yml': 'rotateFirstPlayer: false\nturn:\n  - { id: turn, title: Turn, text: Take one action. }\nactions: []\n',
      'score.yml': 'categories:\n  - { id: vp, label: Victory points }\n',
      'automa.yml': 'name: Bot\ncards:\n  - { id: c1, title: Card, text: Do something. }\n',
    });
    addGame('empty-files-2020', {
      'setup.yml': 'pools: {}\nsteps: []\n',
      'play.yml': 'rotateFirstPlayer: false\nturn: []\nactions: []\n',
      'score.yml': '# nothing yet\n',
    });
    addGame('translated-rules-only-2020', { 'rules/fr/01-regles.md': '# Règles\n\nJouez bien.\n' });
    games = new GamesService(dir);
    games.reload();
  });

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('lists no feature for a game with only game.yml', () => {
    expect(features('bare-2020')).toEqual([]);
  });

  it('lists every feature, in a stable order, for every locale', () => {
    for (const locale of ['en', 'fr'] as const) {
      expect(features('full-2020', locale)).toEqual(['rules', 'setup', 'playAids', 'score', 'automa']);
    }
  });

  it('ignores files that exist but describe nothing', () => {
    expect(features('empty-files-2020')).toEqual([]);
  });

  it('counts rules that exist only in a translation', () => {
    expect(features('translated-rules-only-2020')).toEqual(['rules']);
  });
});
