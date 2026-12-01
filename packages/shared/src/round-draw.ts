/**
 * Round draw of a card-deck automa (`automa.yml` → `roundDraw`): at the start of every round, `count` cards are dealt
 * from a small pool (Lost Ruins of Arnak's rival objectives: 3 of 5). Each dealt card is then completed by the automa
 * first (it scores `points`) or by a player first (no points), and an open card may be replaced by one left in the pool.
 * Pure functions, with an injectable random generator (deterministic tests).
 */

export interface RoundDrawCard {
  id: string;
  title: string;
  text: string;
}

export interface RoundDrawDef {
  label: string;
  intro?: string;
  /** Cards dealt per round by default */
  count: number;
  /** Counts the player may pick instead (always includes `count`) */
  counts: number[];
  /** Points the automa scores for each card it completes first */
  points: number;
  /** Off until the player opts in (an optional mini-expansion) */
  optional: boolean;
  /** Offered only with this expansion in play */
  expansion?: string;
  cards: RoundDrawCard[];
}

export type RoundDrawStatus = 'open' | 'automa' | 'player';

export interface RoundDrawState {
  /** Round number, from 1 */
  round: number;
  /** Cards dealt this round, in order */
  dealt: { id: string; status: RoundDrawStatus }[];
  /** Cards of the pool not dealt (nor replaced) this round */
  pool: string[];
  /** Points the automa scored so far, all rounds */
  points: number;
}

function shuffled<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Deals a new round: the whole pool is reshuffled and `count` cards are dealt; the points carry over. */
export function roundDrawDeal(def: RoundDrawDef, count: number, rng: () => number, previous?: RoundDrawState): RoundDrawState {
  const ids = shuffled(def.cards.map((c) => c.id), rng);
  const n = Math.max(0, Math.min(count, ids.length));
  return {
    round: (previous?.round ?? 0) + 1,
    dealt: ids.slice(0, n).map((id) => ({ id, status: 'open' })),
    pool: ids.slice(n),
    points: previous?.points ?? 0,
  };
}

/** Replaces an open dealt card by a random one left in the pool; the replaced card is out for this round. */
export function roundDrawReplace(state: RoundDrawState, id: string, rng: () => number): RoundDrawState {
  const i = state.dealt.findIndex((d) => d.id === id);
  if (i < 0 || state.dealt[i].status !== 'open' || !state.pool.length) return state;
  const j = Math.floor(rng() * state.pool.length);
  const dealt = [...state.dealt];
  dealt[i] = { id: state.pool[j], status: 'open' };
  return { ...state, dealt, pool: state.pool.filter((_, k) => k !== j) };
}

/** Sets who completed a dealt card first (`open` undoes it); the automa's points follow. */
export function roundDrawResolve(def: RoundDrawDef, state: RoundDrawState, id: string, status: RoundDrawStatus): RoundDrawState {
  const i = state.dealt.findIndex((d) => d.id === id);
  if (i < 0 || state.dealt[i].status === status) return state;
  const before = state.dealt[i].status;
  const points = state.points + (status === 'automa' ? def.points : 0) - (before === 'automa' ? def.points : 0);
  const dealt = [...state.dealt];
  dealt[i] = { id, status };
  return { ...state, dealt, points };
}
