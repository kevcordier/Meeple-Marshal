/**
 * Live round scoring (`score.yml` → `rounds`): games played over several rounds, each round scored with a small
 * calculator described in data, totals accumulating until someone reaches a target.
 * Pure helpers shared by the API (validation, tests) and the web (live tracker), so both compute the same score.
 */

interface RoundFieldBase {
  id: string;
  label: string;
  hint?: string;
}

/** Chips to tap: the round adds up the values picked (`unique`: each value at most once). */
export interface RoundPickField extends RoundFieldBase {
  type: 'pick';
  values: number[];
  unique: boolean;
}

/** A free number input (may be negative), added to the round score. */
export interface RoundNumberField extends RoundFieldBase {
  type: 'number';
}

/** Checkbox: multiplies the points of the `appliesTo` fields (pick / number fields) before anything is added. */
export interface RoundMultiplierField extends RoundFieldBase {
  type: 'multiplier';
  factor: number;
  appliesTo: string[];
}

/** Checkbox: adds fixed points; checked automatically when `autoWhen.field` has at least `autoWhen.count` picks. */
export interface RoundBonusField extends RoundFieldBase {
  type: 'bonus';
  points: number;
  autoWhen?: { field: string; count: number };
}

/** Checkbox: the round scores 0, whatever else was entered (e.g. a bust). */
export interface RoundZeroField extends RoundFieldBase {
  type: 'zero';
}

export type RoundField = RoundPickField | RoundNumberField | RoundMultiplierField | RoundBonusField | RoundZeroField;
export type RoundFieldType = RoundField['type'];

/** `score.yml` → `rounds`. */
export interface RoundsDef {
  /** The game ends at the end of the round in which a total reaches this value (absent = ended by hand) */
  target?: number;
  /** Other targets the players may pick instead of `target` in the new-game form (needs `target`) */
  targets?: number[];
  /** Score category that receives each player's final total when the play is saved (default: the first one) */
  category: string;
  /** Round calculator; absent = one plain number input per player and round */
  calculator?: RoundField[];
}

/** What a player entered for one round. */
export interface RoundInput {
  /** Pick fields: values picked, in tap order */
  picks?: Record<string, number[]>;
  /** Number fields */
  numbers?: Record<string, number>;
  /** Ids of the checkbox fields (multiplier / bonus / zero) ticked by hand */
  checked?: string[];
  /** Round score typed directly (game without calculator) */
  points?: number;
}

/** Is a checkbox field on? A bonus with `autoWhen` is also on as soon as its condition is met. */
export function isFieldOn(field: RoundField, input: RoundInput): boolean {
  if (input.checked?.includes(field.id)) return true;
  if (field.type === 'bonus' && field.autoWhen) {
    return (input.picks?.[field.autoWhen.field]?.length ?? 0) >= field.autoWhen.count;
  }
  return false;
}

/**
 * Score of one round:
 * 1. a `zero` field on → 0;
 * 2. each pick / number field gives its sum, multiplied by every `multiplier` on that applies to it;
 * 3. those sums are added, then the points of every `bonus` on.
 * Multipliers therefore never touch other fields nor bonuses (Flip 7: (numbers × 2) + modifiers + 15).
 * Without a calculator, the round score is the number typed (`points`).
 */
export function roundScore(def: Pick<RoundsDef, 'calculator'>, input: RoundInput): number {
  const fields = def.calculator;
  if (!fields?.length) return input.points ?? 0;
  if (fields.some((f) => f.type === 'zero' && isFieldOn(f, input))) return 0;

  const factor = new Map<string, number>();
  for (const f of fields) {
    if (f.type !== 'multiplier' || !isFieldOn(f, input)) continue;
    for (const target of f.appliesTo) factor.set(target, (factor.get(target) ?? 1) * f.factor);
  }
  let total = 0;
  for (const f of fields) {
    let points = 0;
    if (f.type === 'pick') points = (input.picks?.[f.id] ?? []).reduce((a, b) => a + b, 0);
    else if (f.type === 'number') points = input.numbers?.[f.id] ?? 0;
    else if (f.type === 'bonus' && isFieldOn(f, input)) total += f.points;
    total += points * (factor.get(f.id) ?? 1);
  }
  return total;
}

/** Ranks of totals ("1, 1, 3" on ties), highest first unless `lowestWins`. */
export function rankTotals(totals: number[], lowestWins = false): number[] {
  const better = (a: number, b: number) => (lowestWins ? a < b : a > b);
  return totals.map((t) => 1 + totals.filter((o) => better(o, t)).length);
}

/** The game ends at the end of a round in which some total reached the target. */
export const targetReached = (totals: number[], target: number | undefined) =>
  target !== undefined && totals.some((t) => t >= target);

/** Targets offered in the new-game form: `target` and `targets`, lowest first (empty without a target). */
export const targetOptions = (def: Pick<RoundsDef, 'target' | 'targets'>): number[] =>
  def.target === undefined ? [] : [def.target, ...(def.targets ?? [])].sort((a, b) => a - b);
