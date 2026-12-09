import { describe, expect, it } from 'vitest';
import { GamesService } from '../games/games.service.js';
import { MAX_INDEXES, RulesService, stripMarkdown } from './rules.service.js';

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

describe('RulesService — indexes built on demand, bounded (BLK-058)', () => {
  const games = new GamesService();
  games.reload();
  const slugs = [...games.all().keys()];

  it('indexes nothing at start-up', () => {
    expect(new RulesService(games).indexedKeys()).toEqual([]);
  });

  it('keeps at most MAX_INDEXES, dropping the least recently used', () => {
    const rules = new RulesService(games);
    const keys = slugs.slice(0, MAX_INDEXES + 1);
    expect(keys.length).toBe(MAX_INDEXES + 1);
    for (const slug of keys.slice(0, MAX_INDEXES)) rules.search(slug, 'setup');
    rules.search(keys[0], 'setup'); // the first one used again: the second is now the oldest
    rules.search(keys[MAX_INDEXES], 'setup');
    const kept = rules.indexedKeys();
    expect(kept).toHaveLength(MAX_INDEXES);
    expect(kept).not.toContain(`${keys[1]}:en`);
    expect(kept).toContain(`${keys[0]}:en`);
    expect(kept.at(-1)).toBe(`${keys[MAX_INDEXES]}:en`);
  });

  it('indexes neither an unknown game nor an empty query, and forgets every index on reload', () => {
    const rules = new RulesService(games);
    expect(rules.search('no-such-game', 'setup')).toEqual([]);
    rules.search(slugs[0], '  ');
    expect(rules.indexedKeys()).toEqual([]);
    rules.search(slugs[0], 'setup');
    games.reload();
    expect(rules.indexedKeys()).toEqual([]);
  });
});
