import { countCards, drawColor, type FlipDeckDef, flipDeckNewRound, flipDeckStart, flipDeckTurn } from '@meeple-marshal/shared';
import { parse } from 'yaml';
import { createRng } from '../common/random.js';
import { automaYml } from '../games/games.schemas.js';
import { GamesService } from '../games/games.service.js';
import { servedDetail } from '../../test/served.js';

// Same shape as games/mage-knight-board-game-2011/automa.yml, kept here so content changes do not break the tests.
const DUMMY = `
name: Dummy player
flipDeck:
  colors:
    - { id: red, label: Red }
    - { id: blue, label: Blue }
    - { id: green, label: Green }
    - { id: white, label: White }
  deck: { red: 4, blue: 4, green: 4, white: 4 }
  flip: 3
  extraPerCounter: true
  counters: { label: Crystals, start: 3 }
  addCard: Advanced Action
  addCounter: Crystal
  emptyDeck: End of the Round
`;

const dummy = (): FlipDeckDef => {
  const result = automaYml.safeParse(parse(DUMMY));
  if (!result.success) throw result.error;
  return result.data.flipDeck!;
};

/** Generator replaying fixed values (each in [0, 1)) */
const fixed = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length];
};

describe('flip-deck automa (shared helpers)', () => {
  it('draws a color weighted by the counts, never an empty one', () => {
    const deck = { red: 0, blue: 1, green: 3 };
    expect(drawColor(deck, () => 0)).toBe('blue');
    expect(drawColor(deck, () => 0.3)).toBe('green');
    expect(drawColor(deck, () => 0.99)).toBe('green');
    expect(drawColor({ red: 0 }, () => 0)).toBeUndefined();
  });

  it('starts with the definition deck and the chosen counters', () => {
    const s = flipDeckStart(dummy(), { green: 2, blue: 1 });
    expect(countCards(s.deck)).toBe(16);
    expect(s).toMatchObject({ round: 1, turn: 0, endAnnounced: false, counters: { green: 2, blue: 1 }, discard: {} });
    expect(countCards(flipDeckStart(dummy(), {}, { red: 5 }).deck)).toBe(5);
  });

  it('flips 3 cards, then one more per counter of the last flipped color', () => {
    const def = dummy();
    // deck sorted red, blue, green, white (4 each): 0 → red, 0.99 → white
    const start = flipDeckStart(def, { white: 2 }, { red: 4, white: 4 });
    const s = flipDeckTurn(def, start, fixed(0, 0, 0.99, 0, 0));
    expect(s.last).toEqual({ flipped: ['red', 'red', 'white', 'red', 'red'], extra: 2, announced: false });
    expect(s.deck).toEqual({ red: 0, white: 3 });
    expect(s.discard).toEqual({ red: 4, white: 1 });
    expect(s.turn).toBe(1);
  });

  it('flips no extra card when it holds no counter of the last color', () => {
    const def = dummy();
    const s = flipDeckTurn(def, flipDeckStart(def, { white: 3 }), fixed(0));
    expect(s.last).toMatchObject({ flipped: ['red', 'red', 'red'], extra: 0 });
    expect(countCards(s.deck)).toBe(13);
  });

  it('flips what is left, then announces the end of the round on its next turn', () => {
    const def = dummy();
    let s = flipDeckTurn(def, flipDeckStart(def, { blue: 3 }, { blue: 2 }), Math.random);
    expect(s.last).toMatchObject({ flipped: ['blue', 'blue'], extra: 0, announced: false });
    expect(s.endAnnounced).toBe(false);
    s = flipDeckTurn(def, s, Math.random);
    expect(s.endAnnounced).toBe(true);
    expect(s.last).toEqual({ flipped: [], extra: 0, announced: true });
    // nothing changes any more this round
    expect(flipDeckTurn(def, s, Math.random)).toBe(s);
  });

  it('new round: reshuffles the discard pile, adds the card and the counter', () => {
    const def = dummy();
    let s = flipDeckStart(def, { green: 3 });
    const rng = createRng(42);
    while (!s.endAnnounced) s = flipDeckTurn(def, s, rng);
    expect(countCards(s.deck)).toBe(0);
    expect(countCards(s.discard)).toBe(16);
    const next = flipDeckNewRound(def, s, { card: 'red', counter: 'white' });
    expect(countCards(next.deck)).toBe(17);
    expect(next.deck.red).toBe(5);
    expect(next.counters).toEqual({ green: 3, white: 1 });
    expect(next).toMatchObject({ round: 2, turn: 0, endAnnounced: false, discard: {} });
    expect(next.last).toBeUndefined();
  });

  it('ignores gains the definition does not allow', () => {
    const def = { ...dummy(), addCard: undefined, addCounter: undefined };
    const next = flipDeckNewRound(def, flipDeckStart(def, {}), { card: 'red', counter: 'red' });
    expect(countCards(next.deck)).toBe(16);
    expect(next.counters).toEqual({});
  });

  it('is deterministic with a seeded generator', () => {
    const def = dummy();
    const run = () => flipDeckTurn(def, flipDeckStart(def, { red: 1, blue: 1, green: 1 }), createRng(7)).last;
    expect(run()).toEqual(run());
  });
});

// Same shape as Volkare's deck in games/mage-knight-board-game-2011/modules/volkares-return/automa.yml
const VOLKARE = `
name: Volkare
flipDeck:
  colors:
    - { id: wound, label: Wound, text: He camps }
    - { id: green, label: Green Action, text: He moves }
  deck: { wound: 1, green: 2 }
  flip: 1
  reshuffle: false
  onEmpty: repeat
  emptyDeck: Frenzy
`;

const volkare = (): FlipDeckDef => {
  const result = automaYml.safeParse(parse(VOLKARE));
  if (!result.success) throw result.error;
  return result.data.flipDeck!;
};

describe('flip-deck automa (no counters, no reshuffle, repeat when empty)', () => {
  it('parses without counters, with per-color texts and the new options', () => {
    const def = volkare();
    expect(def.counters).toBeUndefined();
    expect(def).toMatchObject({ reshuffle: false, onEmpty: 'repeat', extraPerCounter: false });
    expect(def.colors[0].text).toBe('He camps');
    // defaults of the original flip deck
    expect(dummy()).toMatchObject({ reshuffle: true, onEmpty: 'end-round' });
  });

  it('keeps playing with an empty deck (frenzy) instead of ending the round', () => {
    const def = volkare();
    let s = flipDeckStart(def, {});
    for (let i = 0; i < 3; i++) s = flipDeckTurn(def, s, Math.random);
    expect(countCards(s.deck)).toBe(0);
    s = flipDeckTurn(def, s, Math.random);
    expect(s.endAnnounced).toBe(false);
    expect(s.last).toEqual({ flipped: [], extra: 0, announced: false, empty: true });
    expect(s.turn).toBe(4);
    expect(flipDeckTurn(def, s, Math.random).turn).toBe(5);
  });

  it('new round without reshuffle: the discard pile stays aside', () => {
    const def = volkare();
    const s = flipDeckTurn(def, flipDeckStart(def, {}), () => 0); // flips the wound
    const next = flipDeckNewRound(def, s);
    expect(next.deck).toEqual({ wound: 0, green: 2 });
    expect(next.discard).toEqual({ wound: 1 });
    expect(next.round).toBe(2);
  });
});

describe('flip-deck automa (automa.yml)', () => {
  it('rejects a deck color that is not declared, and an automa with neither cards nor flipDeck', () => {
    const bad = parse(DUMMY);
    bad.flipDeck.deck.black = 2;
    expect(automaYml.safeParse(bad).success).toBe(false);
    expect(automaYml.safeParse({ name: 'Empty' }).success).toBe(false);
  });

  it('keeps card automas working (cards required, no flipDeck)', () => {
    const r = automaYml.safeParse({ name: 'Deck', cards: [{ id: 'a', title: 'A', text: 'Do A' }] });
    expect(r.success && r.data.flipDeck).toBe(undefined);
  });

  it('serves the automa a module brings (Volkare) next to the game\'s own, translated', () => {
    const games = new GamesService();
    games.reload();
    const de = games.get('mage-knight-board-game-2011', 'de');
    const volkare = de.moduleAutomas['volkares-return'];
    expect(volkare.name).toBe('Volkare (Volkares Rückkehr)');
    expect(volkare.flipDeck).toMatchObject({ flip: 1, reshuffle: false, onEmpty: 'repeat', extraPerCounter: false });
    expect(volkare.flipDeck!.counters).toBeUndefined();
    expect(volkare.flipDeck!.colors.find((c) => c.id === 'wound')?.label).toBe('Verwundung');
    expect(volkare.flipDeck!.colors.every((c) => c.text)).toBe(true);
    // the game's own automa first, then one entry per module automa
    const automas = servedDetail(games, 'mage-knight-board-game-2011', 'fr').automas!;
    expect(automas[0]).toEqual({ name: 'Joueur fictif' });
    expect(automas.flatMap((a) => (a.module ? [a.module] : [])).sort((a, b) => a.localeCompare(b))).toEqual(['volkares-quest', 'volkares-return']);
  });

  it('serves the Mage Knight Dummy player, translated', () => {
    const games = new GamesService();
    games.reload();
    const en = games.get('mage-knight-board-game-2011', 'en').automa!;
    const fr = games.get('mage-knight-board-game-2011', 'fr').automa!;
    expect(en.cards).toEqual([]);
    expect(en.flipDeck).toMatchObject({ flip: 3, extraPerCounter: true, counters: { start: 3 } });
    expect(countCards(en.flipDeck!.deck)).toBe(16);
    expect(fr.name).toBe('Joueur fictif');
    expect(fr.flipDeck!.colors.find((c) => c.id === 'white')?.label).toBe('Blanc');
    expect(fr.flipDeck!.counters?.label).toBe('Cristaux');
    // numbers stay those of the original file
    expect(fr.flipDeck!.deck).toEqual(en.flipDeck!.deck);
  });
});
