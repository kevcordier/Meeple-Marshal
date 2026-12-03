import type { AutomaChoice, Condition, SetupChoice } from './game.js';

/**
 * Règles de mise en place partagées entre l'API (tirage) et le front (formulaire de choix),
 * pour que les deux proposent exactement les mêmes étapes et les mêmes réserves.
 */

/**
 * L'étape (ou l'élément) s'applique-t-elle avec ce nombre de joueurs, ces extensions et ces tirages ?
 *
 * `picks` : ids tirés (ou choisis) par étape. Une étape référencée par `picked` dont le tirage
 * est inconnu (absente de `picks`, ou sans aucun id) laisse la condition ouverte : c'est le cas
 * côté front tant que le joueur laisse le hasard décider. L'API, elle, connaît tous les tirages
 * et passe un tableau vide pour une étape ignorée.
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
    if (!known.length && got.length) continue; // emplacements laissés au hasard
    if (!known.some((id) => ids.includes(id))) return false;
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

/** Élément disponible : jeu de base ou extension jouée. */
export const available = (item: { expansion?: string }, expansions: string[]) =>
  !item.expansion || expansions.includes(item.expansion);

/** Nombre d'éléments à tirer pour une étape `choose` (perPlayer est prioritaire sur count). */
export const choiceSlots = (choose: SetupChoice, players: number) =>
  choose.perPlayer ? choose.perPlayer * players : (choose.count ?? 1);

/** Can this automa be played with `players` human players? (`automa.yml` → `players`, absent = any count) */
export const automaPlays = (automa: Pick<AutomaChoice, 'players'>, players: number): boolean =>
  matches(automa.players ? { players: automa.players } : undefined, players, []);

/** How many seats the automa takes in the turn order with `players` human players (`automa.yml` → `seats`, default 1) */
export function automaSeats(automa: Pick<AutomaChoice, 'seats'>, players: number): number {
  const seats = automa.seats ?? 1;
  return typeof seats === 'number' ? seats : (seats[String(players)] ?? 1);
}
