import { describe, expect, it } from 'vitest';
import { GamesService } from '../games/games.service.js';
import { RulesService, stripMarkdown } from './rules.service.js';

describe('RulesService — modules (Lost Ruins of Arnak)', () => {
  const games = new GamesService();
  games.reload();
  const rules = new RulesService(games);
  const slug = 'lost-ruins-of-arnak-2020';

  it('adds the rules of each module, tagged with it', () => {
    const all = games.get(slug).rules;
    expect(all.some((r) => !r.module)).toBe(true);
    for (const m of ['monkey', 'lizard', 'waterfall', 'tree', 'owl', 'spider']) {
      expect(all.some((r) => r.module === m)).toBe(true);
    }
    expect(games.get(slug, 'fr').rules.find((r) => r.module === 'waterfall')!.title).toBe('Temple de la Cascade');
  });

  it('limits the search to the modules in play', () => {
    expect(rules.search(slug, 'cataracts').some((h) => h.module === 'waterfall')).toBe(true);
    expect(rules.search(slug, 'cataracts', 10, 'en', ['tree']).some((h) => h.module === 'waterfall')).toBe(false);
    expect(rules.search(slug, 'cataracts', 10, 'en', ['waterfall'])[0].module).toBe('waterfall');
  });
});

describe('stripMarkdown', () => {
  it('keeps minus signs and hyphenated words (BLK-012)', () => {
    expect(stripMarkdown('Lose **-1, -1, -2** points in a 2-player game.')).toBe('Lose -1, -1, -2 points in a 2-player game.');
  });

  it('removes list markers, horizontal rules and table separators', () => {
    const md = '- first\n* second\n\n---\n\n| Goal | Bonus |\n| --- | --- |\n| Row | +2 |';
    expect(stripMarkdown(md)).toBe('first second Goal Bonus Row +2');
  });
});

describe('RulesService — snippets keep minus signs (Azul)', () => {
  const games = new GamesService();
  games.reload();
  const rules = new RulesService(games);

  it('shows the floor penalties with their sign', () => {
    const hit = rules.search('azul-2017', 'floor penalties').find((h) => h.id === '03-wall-tiling--floor-penalties');
    expect(hit?.snippet).toContain('-1, -1, -2, -2, -2, -3, -3');
  });
});
