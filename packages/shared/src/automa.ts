/**
 * "Flip deck" automa (`automa.yml` → `flipDeck`): an automated opponent whose deck of colored cards is simulated by
 * the app, as Mage Knight's Dummy player. Each turn it flips `flip` cards to its discard pile, plus (with
 * `extraPerCounter`) one more card per counter it holds of the last flipped card's color. An empty deck at the start
 * of its turn means it announces the end of the round. At each new round the player may add one card and one counter
 * of a chosen color (Mage Knight: the Advanced Action and the Spell color leaving the offers), then its whole deck is
 * reshuffled.
 *
 * The deck is kept as a count per color: drawing a random card weighted by the counts is the same as drawing the top
 * card of a shuffled deck. Pure functions, with an injectable random generator (deterministic tests).
 */

export interface FlipDeckColor {
  id: string;
  label: string;
  /** What a flipped card of this color makes the automa do (shown with the flipped cards) */
  text?: string;
}

export interface FlipDeckDef {
  /** Card colors; the deck and the counters are keyed by these ids */
  colors: FlipDeckColor[];
  /** Starting cards per color id (the player can adjust them before starting) */
  deck: Record<string, number>;
  /** Cards flipped at each turn */
  flip: number;
  /** One more card per counter of the last flipped card's color */
  extraPerCounter: boolean;
  /** Counters the automa holds, by color (Mage Knight: crystals); absent = none */
  counters?: {
    label: string;
    /** How many counters the player places at the start (choosing their colors) */
    start: number;
  };
  /** New round: the discard pile goes back into the deck (default true; false = never reshuffled) */
  reshuffle?: boolean;
  /**
   * Empty deck at the start of its turn: `end-round` (default) = it announces the end of the round and stops until
   * the next round; `repeat` = it keeps playing, each turn shows `emptyDeck` (Volkare's frenzy)
   */
  onEmpty?: 'end-round' | 'repeat';
  /** New round: label of the card the player may add to the deck (absent = none) */
  addCard?: string;
  /** New round: label of the counter the player may add (absent = none) */
  addCounter?: string;
  /** Shown when the automa's deck is empty at the start of its turn */
  emptyDeck: string;
}

export type ColorCounts = Record<string, number>;

export interface FlipDeckTurn {
  /** Colors flipped, in order (the regular flips first, then the extra ones) */
  flipped: string[];
  /** How many of them were extra flips */
  extra: number;
  /** The deck was empty: the automa announced the end of the round instead */
  announced: boolean;
  /** The deck was empty and the automa keeps playing (`onEmpty: repeat`): `emptyDeck` applies */
  empty?: boolean;
}

export interface FlipDeckState {
  deck: ColorCounts;
  discard: ColorCounts;
  counters: ColorCounts;
  /** Round number, from 1 */
  round: number;
  /** Turns played this round */
  turn: number;
  /** The automa announced the end of the current round */
  endAnnounced: boolean;
  last?: FlipDeckTurn;
}

export const countCards = (counts: ColorCounts): number => Object.values(counts).reduce((sum, n) => sum + Math.max(0, n), 0);

const add = (counts: ColorCounts, color: string, n = 1): ColorCounts => ({ ...counts, [color]: (counts[color] ?? 0) + n });

const merge = (a: ColorCounts, b: ColorCounts): ColorCounts =>
  Object.entries(b).reduce((acc, [color, n]) => add(acc, color, n), { ...a });

/** Draws one random card (weighted by the counts) and returns its color, or undefined if the deck is empty. */
export function drawColor(deck: ColorCounts, rng: () => number): string | undefined {
  const total = countCards(deck);
  if (!total) return undefined;
  let r = Math.floor(rng() * total);
  for (const [color, n] of Object.entries(deck)) {
    if (n <= 0) continue;
    if (r < n) return color;
    r -= n;
  }
  return undefined;
}

/** Starting state: `deck` defaults to the definition's composition, `counters` are the player's picks by color. */
export function flipDeckStart(def: FlipDeckDef, counters: ColorCounts, deck: ColorCounts = def.deck): FlipDeckState {
  return { deck: { ...deck }, discard: {}, counters: { ...counters }, round: 1, turn: 0, endAnnounced: false };
}

/** Plays one automa turn. Once the end of the round is announced, the state no longer changes. */
export function flipDeckTurn(def: FlipDeckDef, state: FlipDeckState, rng: () => number): FlipDeckState {
  if (state.endAnnounced) return state;
  if (!countCards(state.deck)) {
    if (def.onEmpty === 'repeat') {
      return { ...state, turn: state.turn + 1, last: { flipped: [], extra: 0, announced: false, empty: true } };
    }
    return { ...state, endAnnounced: true, last: { flipped: [], extra: 0, announced: true } };
  }
  let deck = { ...state.deck };
  let discard = { ...state.discard };
  const flipped: string[] = [];
  const flipOne = () => {
    const color = drawColor(deck, rng);
    if (color === undefined) return false;
    deck = add(deck, color, -1);
    discard = add(discard, color);
    flipped.push(color);
    return true;
  };
  for (let i = 0; i < def.flip && flipOne(); i++);
  const lastColor = flipped[flipped.length - 1];
  const wanted = def.extraPerCounter && lastColor !== undefined ? (state.counters[lastColor] ?? 0) : 0;
  let extra = 0;
  while (extra < wanted && flipOne()) extra++;
  return { ...state, deck, discard, turn: state.turn + 1, last: { flipped, extra, announced: false } };
}

/**
 * New round: the discard pile goes back into the deck (reshuffled; kept aside with `reshuffle: false`), with the added
 * card and counter if any (color ids; ignored when the definition does not allow them).
 */
export function flipDeckNewRound(
  def: FlipDeckDef,
  state: FlipDeckState,
  gains: { card?: string; counter?: string } = {},
): FlipDeckState {
  const reshuffle = def.reshuffle !== false;
  let deck = reshuffle ? merge(state.deck, state.discard) : { ...state.deck };
  if (def.addCard && gains.card) deck = add(deck, gains.card);
  const counters = def.addCounter && gains.counter ? add(state.counters, gains.counter) : state.counters;
  const discard = reshuffle ? {} : { ...state.discard };
  return { deck, discard, counters, round: state.round + 1, turn: 0, endAnnounced: false };
}

/** One roll of a reaction-table automa's die: the face id (labels are resolved by the caller). */
export interface DieRoll {
  die: string;
  face: string;
}

/** Rolls the dice `ids` (in order) among `dice`; an unknown id is skipped. Injectable random generator. */
export function rollDice(dice: { id: string; faces: string[] }[], ids: string[], rng: () => number): DieRoll[] {
  return ids.flatMap((id) => {
    const die = dice.find((d) => d.id === id);
    return die ? [{ die: id, face: die.faces[Math.floor(rng() * die.faces.length)] }] : [];
  });
}
