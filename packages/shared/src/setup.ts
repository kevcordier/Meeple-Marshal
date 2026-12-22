import type { AutomaChoice, Condition, GameSummary, PoolItem, Range, SetupChoice, SetupFilter } from './game.js';

/**
 * Setup rules shared by the API (draw) and the front end (choice form),
 * so that both offer exactly the same steps and the same pools.
 */

/** Allowed player counts: the game's `players`, widened by the `players` of each selected expansion declaring them */
export function playerRange(game: Pick<GameSummary, 'players' | 'expansions'>, expansions: string[]): Range {
  return game.expansions
    .filter((e) => e.players && expansions.includes(e.id))
    .reduce((r, e) => ({ min: Math.min(r.min, e.players!.min), max: Math.max(r.max, e.players!.max) }), game.players);
}

/**
 * Does the step (or item) apply with this number of players, these expansions and these draws?
 *
 * `picks`: ids drawn (or chosen) per step. A step referenced by `picked` whose draw is
 * unknown (missing from `picks`, or without any id) leaves the condition open: that is the case
 * in the front end while the player lets chance decide. The API knows every draw
 * and passes an empty array for a skipped step.
 */
export function matches(
  cond: Condition | undefined,
  players: number,
  expansions: string[],
  picks?: Record<string, (string | null | undefined)[] | undefined>,
): boolean {
  if (!cond) return true;
  if (cond.players?.min !== undefined && players < cond.players.min) return false;
  if (cond.players?.max !== undefined && players > cond.players.max) return false;
  const wanted = conditionExpansions(cond);
  if (wanted.length && !wanted.some((e) => expansions.includes(e))) return false;
  if (excludedExpansions(cond).some((e) => expansions.includes(e))) return false;
  for (const [step, ids] of Object.entries(cond.picked ?? {})) {
    const got = picks?.[step];
    if (got === undefined) continue;
    const known = got.filter((id): id is string => !!id);
    if (!known.length && got.length) continue; // slots left to chance
    if (!known.some((id) => ids.includes(id))) return false;
  }
  for (const [step, { min, max }] of Object.entries(cond.pickCount ?? {})) {
    const got = picks?.[step];
    if (got === undefined) continue;
    if ((min !== undefined && got.length < min) || (max !== undefined && got.length > max)) return false;
  }
  return true;
}

/** Expansion ids named by a condition (`expansion: id` or `expansion: [id, …]`), in file order; [] = none */
export const conditionExpansions = (cond: Condition | undefined): string[] =>
  cond?.expansion === undefined ? [] : Array.isArray(cond.expansion) ? cond.expansion : [cond.expansion];

/**
 * Expansion ids a condition excludes (`withoutExpansion: id` or `withoutExpansion: [id, …]`), in file order;
 * [] = none. Kept apart from `conditionExpansions`, which lists the expansions a step belongs to.
 */
export const excludedExpansions = (cond: Condition | undefined): string[] =>
  cond?.withoutExpansion === undefined
    ? []
    : Array.isArray(cond.withoutExpansion)
      ? cond.withoutExpansion
      : [cond.withoutExpansion];

/** Available item: base game or expansion played. */
export const available = (item: { expansion?: string }, expansions: string[]) =>
  !item.expansion || expansions.includes(item.expansion);

/**
 * Can this item of `pool` be drawn at random with these filter selections (filter id → option ids kept)?
 * An empty or absent selection does not filter; an item tagged with none of a filter's options always stays.
 */
export const passesFilters = (
  item: PoolItem,
  pool: string,
  filters: SetupFilter[] | undefined,
  selected: Record<string, string[]> | undefined,
) =>
  (filters ?? []).every((f) => {
    const keep = selected?.[f.id];
    if (f.pool !== pool || !keep?.length) return true;
    const tags = (item.tags ?? []).filter((t) => f.options.some((o) => o.id === t));
    return !tags.length || tags.some((t) => keep.includes(t));
  });

/** Does any pool item carry a difficulty (fixed or per level)? */
export const hasDifficulty = (pools: Record<string, PoolItem[]>) =>
  Object.values(pools).some((items) => items.some((i) => i.difficulty !== undefined || i.levels));

/** Difficulty of a resolved pick: its level's, else its fixed one, else 0 */
export const pickDifficulty = (pick: PoolItem) =>
  (pick.levels && pick.level !== undefined ? pick.levels[pick.level] : pick.difficulty) ?? 0;

/** Items each player takes on a `perPlayer` step: the wanted count, kept between `perPlayer` and `maxPerPlayer` */
export const playerCounts = (choose: SetupChoice, players: number, counts: number[] = []) => {
  const min = choose.perPlayer ?? 1;
  return Array.from({ length: players }, (_, p) => Math.min(Math.max(counts[p] ?? min, min), choose.maxPerPlayer ?? min));
};

/** Number of items to draw for a `choose` step (perPlayer takes precedence over count). */
export const choiceSlots = (choose: SetupChoice, players: number, counts?: number[]) =>
  choose.perPlayer ? playerCounts(choose, players, counts).reduce((a, b) => a + b, 0) : (choose.count ?? 1);

/**
 * Can this automa be played with `players` human players and these expansions? (`automa.yml` → `players`, absent = any
 * count; `expansion`, absent = always offered)
 */
export const automaPlays = (
  automa: Pick<AutomaChoice, 'players' | 'expansion'>,
  players: number,
  expansions: string[] = [],
): boolean =>
  matches(automa.players ? { players: automa.players } : undefined, players, []) && available(automa, expansions);

/** How many seats the automa takes in the turn order with `players` human players (`automa.yml` → `seats`, default 1) */
export function automaSeats(automa: Pick<AutomaChoice, 'seats'>, players: number): number {
  const seats = automa.seats ?? 1;
  return typeof seats === 'number' ? seats : (seats[String(players)] ?? 1);
}
