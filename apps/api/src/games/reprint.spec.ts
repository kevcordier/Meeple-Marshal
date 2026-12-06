import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { Logger } from '@nestjs/common';
import type { MockInstance } from 'vitest';
import { GamesService, mergeYml } from './games.service.js';

const BASE_YML =
  'name: Base\nbggId: 1\nreleased: 2010\nplayers: { min: 1, max: 4 }\nduration: { min: 30, max: 60 }\n' +
  'designers: [Ann]\nexpansions:\n  - { slug: exp-a, name: A }\n  - { slug: exp-b, name: B }\n';

describe('mergeYml', () => {
  it('merges objects key by key; lists replace; null removes a base key', () => {
    expect(mergeYml({ a: 1, n: { x: 1, y: 2 }, l: [1, 2] }, { n: { y: null }, l: [9], a: null })).toEqual({
      n: { x: 1 },
      l: [9],
    });
  });

  it('keeps a null that removes nothing', () => {
    expect(mergeYml(undefined, { a: null })).toEqual({ a: null });
    expect(mergeYml({}, { a: null })).toEqual({ a: null });
    expect(mergeYml({ n: {} }, { n: { a: null } })).toEqual({ n: { a: null } });
  });
});

describe('re-editions (reprintOf, includedExpansions)', () => {
  let dir: string;
  let games: GamesService;
  const write = (path: string, data: string) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), data);
  };

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'mm-reprint-'));
    write('base-2010/game.yml', BASE_YML);
    write('base-2010/theme.css', "[data-game='base-2010'] { --game-accent: #000; }\n");
    write('base-2010/rules/01-intro.md', '# Intro\n\nBase intro.\n');
    write('base-2010/rules/02-turn.md', '# Turn\n\nBase turn.\n');
    write(
      'base-2010/setup.yml',
      'pools:\n  heroes:\n    - { id: h1, name: H1 }\n    - { id: h2, name: H2, expansion: exp-a }\n' +
        'steps:\n' +
        '  - { id: board, title: Board, text: Place. }\n' +
        '  - { id: classic, title: Classic, text: Old., when: { withoutExpansion: exp-a } }\n' +
        '  - { id: legion, title: Legion, text: New., when: { expansion: exp-a, players: { max: 1 } } }\n' +
        '  - { id: either, title: Either, text: Any., when: { expansion: [exp-a, exp-b] } }\n' +
        '  - { id: bonly, title: B, text: B., when: { expansion: exp-b } }\n' +
        '  - { id: hero, title: Hero, text: Pick., choose: { pool: heroes } }\n',
    );
    write('base-2010/rules/fr/01-intro.md', '# Intro\n\nIntro FR.\n');
    write('base-2010/rules/fr/02-turn.md', '# Tour\n\nTour FR.\n');
    write('base-2010/i18n/fr.yml', 'name: Base FR\nsetup:\n  steps:\n    board: { title: Plateau }\n    hero: { title: Héros }\n');
    write('trim-2021/game.yml', 'reprintOf: base-2010\nname: Trim\nreleased: 2021\n');
    write('trim-2021/setup.yml', 'steps:\n  - { id: board, title: Board, text: Place. }\n');
    write('trim-2021/i18n/fr.yml', 'name: Trim FR\nsetup:\n  steps:\n    hero: null\n');
    write('trim-2021/rules/02-turn.md', '\n  \n');
    write('trim-2021/rules/fr/02-turn.md', '');
    write(
      'reprint-2018/game.yml',
      'reprintOf: base-2010\nname: Reprint\nreleased: 2018\nincludedExpansions: [exp-a]\nplayers: { max: 5 }\n',
    );
    write('reprint-2018/rules/02-turn.md', '# Turn\n\nReprint turn.\n');
    write('reprint-2018/i18n/fr.yml', 'name: Réédition\n');
    write('bad-2019/game.yml', 'reprintOf: base-2010\nname: Bad\nreleased: 2019\nincludedExpansions: [exp-typo]\n');
    write('chain-2020/game.yml', 'reprintOf: reprint-2018\nname: Chain\nreleased: 2020\n');
    games = new GamesService(dir);
    warn = vi.spyOn(Logger.prototype, 'warn');
    games.reload();
  });
  let warn: MockInstance;

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('inherits game.yml key by key, except the BGG id; links to the base game', () => {
    const g = games.get('reprint-2018');
    expect(g.summary.name).toBe('Reprint');
    expect(g.summary.bggId).toBeUndefined();
    expect(g.summary.players).toEqual({ min: 1, max: 5 });
    expect(g.credits.designers).toEqual(['Ann']);
    expect(g.relations).toEqual([{ type: 'reimplementation', slug: 'base-2010' }]);
  });

  it('inherits files and rule chapters, its own ones winning; retargets the theme', () => {
    const g = games.get('reprint-2018');
    expect(g.rules.map((r) => r.markdown).join(' ')).toContain('Base intro.');
    expect(g.rules.map((r) => r.markdown).join(' ')).toContain('Reprint turn.');
    expect(g.rules.map((r) => r.markdown).join(' ')).not.toContain('Base turn.');
    expect(g.themeCss).toContain("[data-game='reprint-2018']");
    const fr = games.get('reprint-2018', 'fr');
    expect(fr.summary.name).toBe('Réédition');
    expect(fr.setup!.steps.find((s) => s.id === 'board')!.title).toBe('Plateau');
  });

  it('resolves the included expansions once: always in play, no longer optional', () => {
    const g = games.get('reprint-2018');
    expect(g.summary.expansions.map((e) => e.id)).toEqual(['exp-b']);
    const steps = Object.fromEntries(g.setup!.steps.map((s) => [s.id, s.when]));
    expect(Object.keys(steps)).toEqual(['board', 'legion', 'either', 'bonly', 'hero']);
    expect(steps.legion).toEqual({ players: { max: 1 } });
    expect(steps.either).toEqual({});
    expect(steps.bonly).toEqual({ expansion: 'exp-b' });
    expect(g.setup!.pools.heroes[1]).toEqual({ id: 'h2', name: 'H2' });
  });

  it('leaves the base game untouched', () => {
    const g = games.get('base-2010');
    expect(g.summary.bggId).toBe(1);
    expect(g.summary.expansions).toHaveLength(2);
    expect(g.setup!.steps).toHaveLength(6);
  });

  it('drops inherited content: `key: null` removes a translation, a blank chapter removes the base one', () => {
    expect(warn.mock.calls.flat().join('\n')).not.toContain('trim-2021');
    const fr = games.get('trim-2021', 'fr');
    expect(fr.setup!.steps.map((s) => s.id)).toEqual(['board']);
    expect(fr.setup!.steps[0].title).toBe('Plateau');
    expect(fr.rules.map((r) => r.title)).toEqual(['Intro']);
    expect(fr.rules[0].markdown).toBe('Intro FR.');
    expect(games.get('trim-2021').rules.map((r) => r.markdown)).toEqual(['Base intro.']);
  });

  it('refuses undeclared included expansions and re-editions of a re-edition', () => {
    expect(games.loadErrors.get('bad-2019')).toContain('exp-typo');
    expect(games.loadErrors.get('chain-2020')).toContain('itself a re-edition');
  });
});
