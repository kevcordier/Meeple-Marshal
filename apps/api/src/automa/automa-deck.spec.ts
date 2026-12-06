import type { AutomaDef } from '@meeple-marshal/shared';
import { parse } from 'yaml';
import { automaYml } from '../games/games.schemas.js';
import { extendGameAutoma, GamesService } from '../games/games.service.js';
import { translateAutoma } from '../games/translate.js';
import { dealAutoma } from './automa-deck.js';

// Same shape as games/lost-ruins-of-arnak-2020/automa.yml, kept here so content changes do not break the tests.
const RIVAL = `
name: Rival
difficulty:
  label: Difficulty
  variants:
    - { id: red, label: Red tiles, tag: Red, points: 1 }
    - { id: purple, label: Purple tiles, tag: Purple, points: 2, expansion: my-expansion }
tiebreaker:
  label: Arrow
  options: [{ id: left, label: Left }, { id: right, label: Right }]
cards:
  - { id: dig-a, title: Dig A, text: dig }
  - { id: dig-b, title: Dig B, text: dig }
  - id: buy
    title: Buy
    text: cheapest
    variants: { red: { text: most expensive }, purple: { text: both } }
  - id: research
    title: Research
    text: not in round V
    variants: { red: { title: Research!, text: every round }, purple: { text: twice in round V } }
  - { id: x, title: Expansion card, text: x, expansion: my-expansion, variants: { red: { text: x+ } } }
`;

const parseAutoma = (yml: string) => automaYml.safeParse(parse(yml));
const rival = (): AutomaDef => {
  const r = parseAutoma(RIVAL);
  if (!r.success) throw r.error;
  return r.data;
};
const variantCounts = (variants: Record<string, string>) =>
  Object.values(variants).reduce<Record<string, number>>((m, v) => ({ ...m, [v]: (m[v] ?? 0) + 1 }), {});

describe('card-deck automa: difficulty variants and tiebreaker', () => {
  it('parses variants, keeping the card title unless given, and the default points', () => {
    const a = rival();
    expect(a.cards.find((c) => c.id === 'buy')?.variants).toEqual({
      red: { title: 'Buy', text: 'most expensive' },
      purple: { title: 'Buy', text: 'both' },
    });
    expect(a.cards.find((c) => c.id === 'research')?.variants?.red).toEqual({ title: 'Research!', text: 'every round' });
    const one = parseAutoma('name: R\ndifficulty: { label: D, variants: [{ id: hard, label: H }] }\ncards: [{ id: a, title: A, text: a, variants: { hard: { text: b } } }]');
    expect(one.success && one.data.difficulty?.variants[0].points).toBe(1);
  });

  it('rejects unknown variants, difficulty without variant cards, duplicate ids, extendsGame with its own difficulty', () => {
    expect(parseAutoma('name: R\ncards: [{ id: a, title: A, text: a, variants: { red: { text: b } } }]').success).toBe(false);
    expect(parseAutoma('name: R\ndifficulty: { label: L, variants: [{ id: red, label: R }] }\ncards: [{ id: a, title: A, text: a }]').success).toBe(false);
    expect(parseAutoma('name: R\ncards: [{ id: a, title: A, text: a }, { id: a, title: B, text: b }]').success).toBe(false);
    const sameOption = 'name: R\ntiebreaker: { label: T, options: [{ id: l, label: L }, { id: l, label: R }] }\ncards: [{ id: a, title: A, text: a }]';
    expect(parseAutoma(sameOption).success).toBe(false);
    expect(parseAutoma('name: R\nextendsGame: true\ntiebreaker: { label: T, options: [{ id: l, label: L }, { id: r, label: R }] }\ncards: [{ id: a, title: A, text: a }]').success).toBe(false);
    expect(parseAutoma('name: R\nextendsGame: true\ncards: [{ id: a, title: A, text: a }]').success).toBe(true);
  });

  it('no counts deals every card in its normal version; variants of expansions not in play are not offered', () => {
    const deck = dealAutoma(rival(), { seed: 1, expansions: [] });
    expect(deck.cards).toHaveLength(4);
    expect(deck.variants).toEqual({});
    expect(deck.cards.some((c) => c.variant)).toBe(false);
    expect(deck.difficulty?.variants.map((v) => [v.id, v.max])).toEqual([['red', 2]]);
    expect(deck.difficulty?.cards).toBe(2);
    const withExpansion = dealAutoma(rival(), { seed: 1, expansions: ['my-expansion'] }).difficulty!;
    expect(withExpansion.variants.map((v) => [v.id, v.max, v.points])).toEqual([['red', 3, 1], ['purple', 2, 2]]);
    expect(withExpansion.cards).toBe(3);
    // a purple count without the expansion is ignored
    expect(dealAutoma(rival(), { seed: 1, expansions: [], counts: { purple: 2 } }).variants).toEqual({});
  });

  it('counts deal that many random cards in each variant, never one card twice', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const deck = dealAutoma(rival(), { seed, expansions: ['my-expansion'], counts: { red: 1, purple: 2 } });
      expect(variantCounts(deck.variants)).toEqual({ red: 1, purple: 2 });
      for (const c of deck.cards.filter((x) => x.variant)) expect(deck.variants[c.id]).toBe(c.variant);
      // purple can only go to buy/research, so red takes the remaining one of the three
      expect(deck.variants.x).toBe('red');
    }
    // more than available: as many as possible
    const all = dealAutoma(rival(), { seed: 1, expansions: [], counts: { red: 9 } });
    expect(all.variants).toEqual({ buy: 'red', research: 'red' });
    expect(all.cards.find((c) => c.id === 'research')).toMatchObject({ title: 'Research!', text: 'every round', variant: 'red' });
  });

  it('explicit variants win over counts and keep the same cards on a reshuffle', () => {
    const deck = dealAutoma(rival(), {
      seed: 9,
      expansions: ['my-expansion'],
      variants: { research: 'purple', 'dig-a': 'red', buy: 'nope' },
      counts: { red: 2 },
    });
    expect(deck.variants).toEqual({ research: 'purple' });
    expect(deck.cards.find((c) => c.id === 'research')).toMatchObject({ title: 'Research', text: 'twice in round V', variant: 'purple' });
    expect(dealAutoma(rival(), { seed: 10, expansions: [], variants: {} }).variants).toEqual({});
  });

  it('spreads the tiebreaker options evenly over the deck', () => {
    for (const seed of [1, 2, 3]) {
      const ties = dealAutoma(rival(), { seed, expansions: [] }).cards.map((c) => c.tiebreaker);
      expect(ties.filter((t) => t === 'Left')).toHaveLength(2);
      expect(ties.filter((t) => t === 'Right')).toHaveLength(2);
    }
    const plain = rival();
    delete plain.tiebreaker;
    const deck = dealAutoma(plain, { seed: 1, expansions: [] });
    expect(deck.tiebreaker).toBeUndefined();
    expect(deck.cards.every((c) => c.tiebreaker === undefined)).toBe(true);
  });

  it('is deterministic for the same seed and options', () => {
    const deal = () => dealAutoma(rival(), { seed: 42, expansions: ['my-expansion'], counts: { red: 1, purple: 1 } });
    expect(deal()).toEqual(deal());
  });

  it('setAside leaves that many random cards out of every deal, and must leave at least one card', () => {
    const def = { ...rival(), setAside: 1 };
    const decks = [1, 2, 3, 4, 5, 6].map((seed) => dealAutoma(def, { seed, expansions: [] }));
    for (const d of decks) expect(d.cards).toHaveLength(3);
    // a different card is left out depending on the shuffle
    const missing = new Set(decks.map((d) => ['dig-a', 'dig-b', 'buy', 'research'].find((id) => !d.cards.some((c) => c.id === id))));
    expect(missing.size).toBeGreaterThan(1);
    expect(parseAutoma(`${RIVAL}setAside: 1\n`).success).toBe(true);
    expect(parseAutoma(`${RIVAL}setAside: 5\n`).success).toBe(false);
  });

  it('translates variants (inherited titles follow the translated card title), difficulty and tiebreaker labels', () => {
    const warnings: string[] = [];
    const fr = translateAutoma(
      rival(),
      {
        difficulty: { label: 'Difficulté', variants: { red: { label: 'Tuiles rouges' } } },
        tiebreaker: { label: 'Flèche', options: { left: 'Gauche' } },
        cards: {
          buy: { title: 'Acheter', variants: { red: { text: 'la plus chère' } } },
          research: { title: 'Rechercher' },
          'dig-a': { variants: { red: { text: 'oops' } } },
        },
      },
      'fr',
      warnings,
    );
    expect(fr.difficulty?.label).toBe('Difficulté');
    expect(fr.difficulty?.variants.map((v) => [v.label, v.tag])).toEqual([['Tuiles rouges', 'Red'], ['Purple tiles', 'Purple']]);
    expect(fr.tiebreaker?.options.map((o) => o.label)).toEqual(['Gauche', 'Right']);
    expect(fr.cards.find((c) => c.id === 'buy')?.variants).toEqual({
      red: { title: 'Acheter', text: 'la plus chère' },
      purple: { title: 'Acheter', text: 'both' },
    });
    // its own title is kept
    expect(fr.cards.find((c) => c.id === 'research')?.variants?.red.title).toBe('Research!');
    expect(fr.cards.find((c) => c.id === 'dig-a')?.variants).toBeUndefined();
    expect(warnings).toEqual(['fr.cards.dig-a.variants.red: the card has no such variant']);
  });

  it('a module automa extending the game adds its cards to the game rival', () => {
    const extra = parseAutoma('name: Rival (temple)\nextendsGame: true\ncards: [{ id: temple, title: Temple, text: t }]');
    if (!extra.success) throw extra.error;
    const merged = extendGameAutoma(rival(), extra.data);
    expect(merged.name).toBe('Rival (temple)');
    expect(merged.cards.map((c) => c.id)).toEqual(['dig-a', 'dig-b', 'buy', 'research', 'x', 'temple']);
    expect(merged.difficulty).toEqual(rival().difficulty);
    expect(merged.tiebreaker).toEqual(rival().tiebreaker);
  });

  it('serves the Lost Ruins of Arnak rival: 10 tiles, red and purple versions, Spider and Owl Temple tiles', () => {
    const games = new GamesService();
    games.reload();
    const twisted = 'lost-ruins-of-arnak-twisted-paths-2025';
    const en = games.get('lost-ruins-of-arnak-2020', 'en');
    const fr = games.get('lost-ruins-of-arnak-2020', 'fr');
    const rivalEn = en.automa!;
    expect(rivalEn.cards).toHaveLength(10);
    expect(rivalEn.cards.filter((c) => c.variants?.red && c.variants.purple)).toHaveLength(5);
    expect(rivalEn.difficulty?.variants.map((v) => [v.id, v.points, v.expansion])).toEqual([['red', 1, undefined], ['purple', 2, twisted]]);
    expect(rivalEn.tiebreaker?.options.map((o) => o.id)).toEqual(['left', 'right']);

    const rivalFr = fr.automa!;
    expect(rivalFr.name).toBe('Expédition rivale');
    expect(rivalFr.difficulty?.variants.map((v) => v.label)).toEqual(['Tuiles rouges', 'Tuiles violettes']);
    expect(rivalFr.cards.every((c, i) => c.title !== rivalEn.cards[i].title)).toBe(true);
    for (const c of rivalFr.cards.filter((x) => x.variants)) {
      expect(Object.values(c.variants!).every((v) => v.title === c.title)).toBe(true);
    }
    // base game: red only, 5 of them at most; with Twisted Paths, 3 purple + 2 red
    expect(dealAutoma(rivalFr, { seed: 3, expansions: [] }).difficulty?.variants.map((v) => v.max)).toEqual([5]);
    const deck = dealAutoma(rivalFr, { seed: 3, expansions: [twisted], counts: { red: 2, purple: 3 } });
    expect(variantCounts(deck.variants)).toEqual({ red: 2, purple: 3 });
    expect(deck.cards.filter((c) => c.tiebreaker === '← Gauche')).toHaveLength(5);

    for (const [module, card] of [['spider', 'spider-temple'], ['owl', 'owl-temple']]) {
      const enModule = en.moduleAutomas[module];
      const frModule = fr.moduleAutomas[module];
      expect(enModule.cards.map((c) => c.id)).toEqual([...rivalEn.cards.map((c) => c.id), card]);
      expect(frModule.cards.at(-1)?.title).toMatch(/^Temple/);
      // the game's cards come translated, with the game's difficulty and tiebreaker
      expect(frModule.cards[0].title).toBe(rivalFr.cards[0].title);
      expect(frModule.difficulty).toEqual(rivalFr.difficulty);
      expect(dealAutoma(frModule, { seed: 1, expansions: [twisted] }).cards).toHaveLength(11);
    }
  });
});
