import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type AutomaDef, automaPlays, rollDice } from '@meeple-marshal/shared';
import { parse } from 'yaml';
import { automaYml } from '../games/games.schemas.js';
import { GamesService } from '../games/games.service.js';
import { translateAutoma } from '../games/translate.js';
import { servedDetail, servedList } from '../../test/served.js';
import { dealAutoma } from './automa-deck.js';

// Reaction-table automa (Concordia Solitaria's Contrarius shape, placeholder dice).
const RIVAL = `
name: Rival
players: { max: 1 }
expansion: exp-solo
dice:
  - { id: blue, name: Blue die, faces: [1, 2, 3, 4, 5, 1] }
  - { id: red, name: Red die, faces: [land, sea, card], labels: { land: Land colonist, sea: Sea colonist } }
reactions:
  - id: prefect
    title: Prefect
    options:
      - { id: produce, label: You produced, text: 1 VP per house. }
      - { id: cash, label: You took the cash, text: 2 VP. }
  - { id: architect, title: Architect, text: Takes the rolled card., dice: [blue] }
  - id: colonist
    title: Colonist
    options:
      - { id: place, label: You placed colonists, text: Rolls., dice: [red] }
      - { id: money, label: You took money, text: 2 VP. }
  - { id: magister, title: Magister, text: Again., expansion: exp-b }
  - { id: duo, title: Duo, text: Two players only., when: { players: { min: 2 } } }
`;

const parsed = (yml: string) => automaYml.safeParse(parse(yml));
const rival = (): AutomaDef => {
  const r = parsed(RIVAL);
  if (!r.success) throw r.error;
  return r.data;
};
/** Issue messages of a failed parse */
const errors = (yml: string) => {
  const r = parsed(yml);
  return r.success ? [] : r.error.issues.map((i) => i.message);
};

describe('reaction-table automa (automa.yml → reactions, dice)', () => {
  it('parses reactions and dice, faces as strings', () => {
    const a = rival();
    expect(a.cards).toEqual([]);
    expect(a.dice?.[0].faces).toEqual(['1', '2', '3', '4', '5', '1']);
    expect(a.reactions?.map((r) => r.id)).toEqual(['prefect', 'architect', 'colonist', 'magister', 'duo']);
    expect(a.expansion).toBe('exp-solo');
  });

  it('rejects malformed reaction tables', () => {
    const dice = 'dice:\n  - { id: d, name: D, faces: [a, b] }\n';
    expect(errors(`name: X\n${dice}reactions:\n  - { id: r, title: R, text: T, dice: [nope] }\n`)).toContain('reaction "r": unknown die "nope"');
    expect(errors('name: X\nreactions:\n  - { id: r, title: R }\n')).toContain('reaction "r" needs either a text or options');
    expect(
      errors('name: X\nreactions:\n  - { id: r, title: R, text: T, options: [{ id: a, label: A }, { id: b, label: B }] }\n'),
    ).toContain('reaction "r" needs either a text or options');
    expect(errors('name: X\nreactions:\n  - { id: r, title: R, options: [{ id: a, label: A }] }\n')).toContain(
      'reaction "r" needs at least 2 options',
    );
    expect(errors('name: X\nreactions:\n  - { id: r, title: R, options: [{ id: a, label: A }, { id: a, label: B }] }\n')).toContain(
      'reaction "r": duplicate option id',
    );
    expect(errors('name: X\nreactions:\n  - { id: r, title: R, text: T }\n  - { id: r, title: S, text: U }\n')).toContain(
      'duplicate reaction id "r"',
    );
    expect(errors(`name: X\ndice:\n  - { id: d, name: D, faces: [a], labels: { z: Z } }\nreactions:\n  - { id: r, title: R, text: T }\n`)).toContain(
      'label of unknown face "z"',
    );
    expect(errors(`name: X\n${dice}`)).toContain('`dice` are only rolled by `reactions`');
    expect(errors('name: X\ncards:\n  - { id: c, title: C, text: T }\nreactions:\n  - { id: r, title: R, text: T }\n')).toContain(
      '`reactions` cannot be combined with cards, flipDeck, difficulty, tiebreaker, roundDraw, setAside or extendsGame',
    );
    expect(errors('name: X\nextendsGame: true\nreactions:\n  - { id: r, title: R, text: T }\n').length).toBeGreaterThan(0);
    expect(errors('name: X\n')).toContain('automa.yml needs cards, a flipDeck or reactions');
    const card = 'cards:\n  - { id: c, title: C, text: T }\n';
    expect(errors(`name: X\nprompt: P\n${card}`)).toContain('`prompt` is only used by `reactions`');
    expect(errors(`name: X\noptionPrompt: O\n${card}`)).toContain('`optionPrompt` is only used by `reactions`');
  });

  it('serves the prompts of the reaction table, absent by default (the app questions then apply)', () => {
    const yml = `${RIVAL}prompt: Which bot is playing?\noptionPrompt: Suit of the {card} order card?\n`;
    const r = parsed(yml);
    if (!r.success) throw r.error;
    const deck = dealAutoma(r.data, { seed: 1, expansions: [] });
    expect(deck.prompt).toBe('Which bot is playing?');
    expect(deck.optionPrompt).toBe('Suit of the {card} order card?');
    const plain = dealAutoma(rival(), { seed: 1, expansions: [] });
    expect('prompt' in plain).toBe(false);
    expect('optionPrompt' in plain).toBe(false);
  });

  it('deals the reactions of the expansions and player count in play, with the dice', () => {
    const ids = (expansions: string[], players?: number) =>
      dealAutoma(rival(), { seed: 1, expansions, players }).reactions?.map((r) => r.id);
    expect(ids([])).toEqual(['prefect', 'architect', 'colonist']);
    expect(ids(['exp-b'])).toEqual(['prefect', 'architect', 'colonist', 'magister']);
    expect(ids([], 2)).toEqual(['prefect', 'architect', 'colonist', 'duo']);
    const deck = dealAutoma(rival(), { seed: 1, expansions: [] });
    expect(deck.cards).toEqual([]);
    expect(deck.dice?.map((d) => d.id)).toEqual(['blue', 'red']);
  });

  it('rolls the dice in order with the given generator, faces weighted by repetition', () => {
    const dice = rival().dice!;
    const values = [0.99, 0, 0.5];
    let i = 0;
    const rng = () => values[i++];
    expect(rollDice(dice, ['blue', 'red', 'nope', 'red'], rng)).toEqual([
      { die: 'blue', face: '1' },
      { die: 'red', face: 'land' },
      { die: 'red', face: 'sea' },
    ]);
    // face "1" is twice on the 6-face blue die
    let n = 0;
    const counts: Record<string, number> = {};
    for (let k = 0; k < 600; k++) {
      const { face } = rollDice(dice, ['blue'], () => ((n++ % 600) + 0.5) / 600)[0];
      counts[face] = (counts[face] ?? 0) + 1;
    }
    expect(counts['1']).toBe(200);
    expect(counts['2']).toBe(100);
  });

  it('offers the automa only with its expansion in play', () => {
    expect(automaPlays({ players: { max: 1 }, expansion: 'exp-solo' }, 1, ['exp-solo'])).toBe(true);
    expect(automaPlays({ players: { max: 1 }, expansion: 'exp-solo' }, 1, [])).toBe(false);
    expect(automaPlays({ players: { max: 1 } }, 1)).toBe(true);
  });

  it('translates dice names, labels, reactions and options, and warns on unknown ids', () => {
    const warnings: string[] = [];
    const fr = translateAutoma(
      rival(),
      {
        dice: { red: { name: 'Dé rouge', labels: { land: 'Colon terrestre', zzz: 'X' } }, ghost: { name: 'G' } },
        reactions: {
          prefect: { title: 'Préfet', options: { cash: { label: "Vous avez pris l'argent" } } },
          architect: { text: 'Prend la carte tirée.' },
        },
      },
      'fr automa',
      warnings,
    );
    const red = fr.dice!.find((d) => d.id === 'red')!;
    expect(red.name).toBe('Dé rouge');
    expect(red.labels).toEqual({ land: 'Colon terrestre', sea: 'Sea colonist', zzz: 'X' });
    expect(fr.reactions![0].title).toBe('Préfet');
    expect(fr.reactions![0].options![1]).toEqual({ id: 'cash', label: "Vous avez pris l'argent", text: '2 VP.' });
    expect(fr.reactions![1].text).toBe('Prend la carte tirée.');
    expect(warnings.join('\n')).toMatch(/ghost/);
    expect(warnings.join('\n')).toMatch(/zzz/);
  });

  it('translates the prompts, and adds none to an automa without them', () => {
    const r = parsed(`${RIVAL}prompt: Which bot?\noptionPrompt: Suit of the {card}?\n`);
    if (!r.success) throw r.error;
    const tr = { prompt: 'Quel bot ?', optionPrompt: 'Couleur du {card} ?' };
    const fr = translateAutoma(r.data, tr, 'fr automa', []);
    expect(fr).toMatchObject(tr);
    expect(translateAutoma(r.data, { prompt: 'Quel bot ?' }, 'fr automa', []).optionPrompt).toBe('Suit of the {card}?');
    const plain = translateAutoma(rival(), tr, 'fr automa', []);
    expect('prompt' in plain || 'optionPrompt' in plain).toBe(false);
  });
});

describe('GamesService — reaction-table automa in a game folder', () => {
  let dir: string;
  let games: GamesService;
  const GAME_YML =
    'name: Test Game\nreleased: 2020\nplayers: { min: 1, max: 4 }\nduration: { min: 30, max: 60 }\n' +
    'expansions:\n  - { slug: exp-solo, name: Solo }\n  - { slug: exp-b, name: B }\n';
  const addGame = (slug: string, files: Record<string, string>) => {
    mkdirSync(join(dir, slug));
    writeFileSync(join(dir, slug, 'game.yml'), GAME_YML);
    for (const [name, data] of Object.entries(files)) writeFileSync(join(dir, slug, name), data);
  };
  const loaded = (slug: string) => servedList(games).some((g) => g.slug === slug);

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'mm-reactions-'));
    addGame('reactions-2020', { 'automa.yml': RIVAL });
    addGame('reaction-prompts-2020', { 'automa.yml': `${RIVAL}prompt: Which bot?\noptionPrompt: Suit of the {card}?\n` });
    mkdirSync(join(dir, 'reaction-prompts-2020', 'i18n'), { recursive: true });
    writeFileSync(join(dir, 'reaction-prompts-2020', 'i18n', 'fr.yml'), 'automa:\n  prompt: Quel bot ?\n  optionPrompt: Couleur du {card} ?\n');
    addGame('prompt-without-reactions-2020', { 'automa.yml': 'name: X\nprompt: P\ncards:\n  - { id: c, title: C, text: T }\n' });
    addGame('reaction-typo-2020', { 'automa.yml': 'name: X\nreactions:\n  - { id: r, title: R, text: T, expansion: exp-typo }\n' });
    addGame('automa-expansion-typo-2020', { 'automa.yml': 'name: X\nexpansion: exp-typo\nreactions:\n  - { id: r, title: R, text: T }\n' });
    games = new GamesService(dir);
    games.reload();
  });

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('loads it and serves its expansion in the automa choices', () => {
    expect(loaded('reactions-2020')).toBe(true);
    expect(servedDetail(games, 'reactions-2020').automas).toEqual([{ name: 'Rival', players: { max: 1 }, expansion: 'exp-solo' }]);
  });

  it('loads the prompts and their translation, and rejects them without reactions', () => {
    expect(games.get('reaction-prompts-2020', 'en').automa).toMatchObject({ prompt: 'Which bot?', optionPrompt: 'Suit of the {card}?' });
    expect(games.get('reaction-prompts-2020', 'fr').automa).toMatchObject({ prompt: 'Quel bot ?', optionPrompt: 'Couleur du {card} ?' });
    expect(loaded('prompt-without-reactions-2020')).toBe(false);
  });

  it('rejects an undeclared expansion on a reaction or on the automa', () => {
    expect(loaded('reaction-typo-2020')).toBe(false);
    expect(loaded('automa-expansion-typo-2020')).toBe(false);
  });
});
