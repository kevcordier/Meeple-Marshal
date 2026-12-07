import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type RoundInput, type RoundsDef, rankTotals, roundScore, targetOptions, targetReached } from '@meeple-marshal/shared';
import { parse } from 'yaml';
import { z } from 'zod';
import { scoreYml } from './games.schemas.js';
import { GamesService } from './games.service.js';
import { servedDetail } from '../../test/served.js';

// Same shape as games/flip-7-2024/score.yml, kept here so content changes do not break the tests.
const FLIP7_SCORE = `
categories:
  - { id: points, label: Total points }
lowestWins: false
rounds:
  target: 200
  calculator:
    - { id: numbers, label: Number cards, type: pick, values: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], unique: true }
    - { id: double, label: x2, type: multiplier, factor: 2, appliesTo: [numbers] }
    - { id: modifiers, label: Modifiers, type: pick, values: [2, 4, 6, 8, 10], unique: true }
    - { id: flip-7, label: Flip 7, hint: Seven different numbers, type: bonus, points: 15, autoWhen: { field: numbers, count: 7 } }
    - { id: bust, label: Bust, type: zero }
`;

const parseScore = (yml: string) => scoreYml.safeParse(parse(yml));
const flip7 = (): RoundsDef => {
  const result = parseScore(FLIP7_SCORE);
  if (!result.success) throw result.error;
  return result.data.rounds!;
};

describe('score.yml rounds schema', () => {
  it('accepts the Flip 7 block and defaults the target category to the first one', () => {
    const rounds = flip7();
    expect(rounds.target).toBe(200);
    expect(rounds.category).toBe('points');
    expect(rounds.calculator!.map((f) => f.type)).toEqual(['pick', 'multiplier', 'pick', 'bonus', 'zero']);
    expect(rounds.calculator![0]).toMatchObject({ unique: true });
  });

  it('accepts a block without calculator (plain number per round)', () => {
    const result = parseScore('categories: [{ id: vp, label: VP }]\nrounds: { target: 100 }\n');
    expect(result.success && result.data.rounds).toEqual({ target: 100, category: 'vp' });
  });

  it('accepts alternative targets', () => {
    const result = parseScore('categories: [{ id: vp, label: VP }]\nrounds: { target: 15, targets: [20, 10] }\n');
    expect(result.success && result.data.rounds).toEqual({ target: 15, targets: [20, 10], category: 'vp' });
  });

  it('leaves games without rounds unchanged', () => {
    const result = parseScore('categories: [{ id: vp, label: VP }]\n');
    expect(result.success && result.data.rounds).toBeUndefined();
  });

  it.each([
    ['an unknown appliesTo id', FLIP7_SCORE.replace('appliesTo: [numbers]', 'appliesTo: [cards]'), 'applies to "cards"'],
    ['appliesTo on a checkbox field', FLIP7_SCORE.replace('appliesTo: [numbers]', 'appliesTo: [bust]'), 'applies to "bust"'],
    ['an unknown autoWhen field', FLIP7_SCORE.replace('field: numbers', 'field: cards'), 'depends on "cards"'],
    ['a duplicate field id', FLIP7_SCORE.replace('id: modifiers', 'id: numbers'), 'duplicate field id "numbers"'],
    ['an unknown field type', FLIP7_SCORE.replace('type: zero', 'type: reset'), ''],
    ['duplicate pick values', FLIP7_SCORE.replace('[2, 4, 6, 8, 10]', '[2, 2]'), 'values must be distinct'],
    ['an unknown category', FLIP7_SCORE.replace('target: 200', 'target: 200\n  category: total'), 'unknown score category "total"'],
    ['no category at all', 'categories: []\nrounds: { target: 10 }\n', 'rounds needs a score category'],
    ['targets without a target', 'categories: [{ id: vp, label: VP }]\nrounds: { targets: [10] }\n', 'targets needs a target'],
    ['a target listed again in targets', 'categories: [{ id: vp, label: VP }]\nrounds: { target: 15, targets: [10, 15] }\n', 'duplicate target 15'],
    ['a duplicate in targets', 'categories: [{ id: vp, label: VP }]\nrounds: { target: 15, targets: [10, 10] }\n', 'duplicate target 10'],
    ['a non-positive target in targets', 'categories: [{ id: vp, label: VP }]\nrounds: { target: 15, targets: [0] }\n', 'targets'],
    ['an empty targets list', 'categories: [{ id: vp, label: VP }]\nrounds: { target: 15, targets: [] }\n', 'targets'],
    ['a category with a multiplier', 'categories: [{ id: vp, label: VP, multiplier: 2 }]\nrounds: {}\n', 'no multiplier nor table'],
  ])('rejects %s', (_, yml, message) => {
    const result = parseScore(yml);
    expect(result.success).toBe(false);
    expect(z.prettifyError(result.error!)).toContain(message);
  });
});

describe('roundScore (Flip 7 calculator)', () => {
  const score = (input: RoundInput) => roundScore(flip7(), input);

  it('doubles the number cards only, then adds modifiers', () => {
    expect(score({ picks: { numbers: [12, 9, 7, 3], modifiers: [4] }, checked: ['double'] })).toBe(66);
  });

  it('adds the Flip 7 bonus automatically with seven numbers', () => {
    expect(score({ picks: { numbers: [0, 1, 2, 3, 4, 5, 6] } })).toBe(21 + 15);
  });

  it('never doubles the Flip 7 bonus', () => {
    expect(score({ picks: { numbers: [0, 1, 2, 3, 4, 5, 6] }, checked: ['double'] })).toBe(42 + 15);
  });

  it('adds a bonus ticked by hand', () => {
    expect(score({ picks: { numbers: [5] }, checked: ['flip-7'] })).toBe(20);
  });

  it('scores 0 on a bust, whatever was entered', () => {
    expect(score({ picks: { numbers: [12, 11, 10], modifiers: [10] }, checked: ['double', 'flip-7', 'bust'] })).toBe(0);
  });

  it('scores modifiers without number cards', () => {
    expect(score({ picks: { modifiers: [10] } })).toBe(10);
  });

  it('makes x2 worth nothing without number cards', () => {
    expect(score({ checked: ['double'] })).toBe(0);
    expect(score({})).toBe(0);
  });

  it('uses the typed points when there is no calculator', () => {
    expect(roundScore({}, { points: 17 })).toBe(17);
    expect(roundScore({}, {})).toBe(0);
  });

  it('stacks multipliers and supports number fields', () => {
    const def: Pick<RoundsDef, 'calculator'> = {
      calculator: [
        { id: 'tricks', label: 'Tricks', type: 'number' },
        { id: 'double', label: 'x2', type: 'multiplier', factor: 2, appliesTo: ['tricks'] },
        { id: 'triple', label: 'x3', type: 'multiplier', factor: 3, appliesTo: ['tricks'] },
      ],
    };
    expect(roundScore(def, { numbers: { tricks: -2 }, checked: ['double', 'triple'] })).toBe(-12);
  });
});

describe('rankTotals / targetReached', () => {
  it('ranks highest first with shared ranks on ties', () => {
    expect(rankTotals([120, 205, 120, 90])).toEqual([2, 1, 2, 4]);
  });

  it('ranks lowest first when lowestWins', () => {
    expect(rankTotals([120, 205, 90], true)).toEqual([2, 3, 1]);
  });

  it('tells when a total reached the target', () => {
    expect(targetReached([150, 199], 200)).toBe(false);
    expect(targetReached([150, 200], 200)).toBe(true);
    expect(targetReached([500], undefined)).toBe(false);
  });

  it('offers the target and the alternative targets, lowest first', () => {
    expect(targetOptions({ target: 15, targets: [20, 10] })).toEqual([10, 15, 20]);
    expect(targetOptions({ target: 200 })).toEqual([200]);
    expect(targetOptions({})).toEqual([]);
  });
});

describe('GamesService with score rounds', () => {
  let dir: string;
  let games: GamesService;
  const slug = 'race-game-2024';

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'mm-rounds-'));
    const files: Record<string, string> = {
      'game.yml': 'name: Race Game\nreleased: 2024\nplayers: { min: 2, max: 6 }\nduration: { min: 20, max: 20 }\n',
      'score.yml': FLIP7_SCORE,
      'i18n/fr.yml': [
        'score:',
        '  rounds:',
        '    calculator:',
        '      numbers: { label: Cartes Nombre }',
        '      bust: { label: Sauté, hint: La manche rapporte 0 }',
        '      unknown-field: { label: Inconnu }',
      ].join('\n'),
    };
    for (const [name, data] of Object.entries(files)) {
      mkdirSync(join(dir, slug, name, '..'), { recursive: true });
      writeFileSync(join(dir, slug, name), data);
    }
    games = new GamesService(dir);
    games.reload();
  });

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('loads a game with score rounds and no play.yml, listed with game aids', () => {
    const game = servedDetail(games, slug);
    expect(game.play).toBeUndefined();
    expect(game.score!.rounds!.target).toBe(200);
    expect(game.features).toEqual(['playAids', 'score']);
  });

  it('translates calculator labels and hints, keeping everything else', () => {
    const fr = servedDetail(games, slug, 'fr').score!.rounds!;
    const en = servedDetail(games, slug).score!.rounds!;
    expect(fr.calculator!.find((f) => f.id === 'numbers')).toMatchObject({ label: 'Cartes Nombre', type: 'pick' });
    expect(fr.calculator!.find((f) => f.id === 'bust')).toMatchObject({ label: 'Sauté', hint: 'La manche rapporte 0' });
    // untranslated texts keep the original; ids, values and order are unchanged
    expect(fr.calculator!.find((f) => f.id === 'double')!.label).toBe('x2');
    expect(fr.calculator!.map((f) => f.id)).toEqual(en.calculator!.map((f) => f.id));
    expect(en.calculator!.find((f) => f.id === 'numbers')!.label).toBe('Number cards');
    expect(roundScore(fr, { picks: { numbers: [12, 9, 7, 3], modifiers: [4] }, checked: ['double'] })).toBe(66);
  });
});
