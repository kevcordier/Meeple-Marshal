import type { PickCriteria, PickOptions } from './api.js';
import { complexityRank } from './facts.js';
import type { BggLink, LibraryItem } from './library.js';
import type { Locale } from './locales.js';

/**
 * Whether a library item matches the picker criteria (absent criterion = no filter).
 * Unknown game data (players, playing time, complexity) keeps the game rather than excluding it;
 * tags and mechanics are facts about the item, so a missing value excludes it.
 * Shared by the API random picker and the library advanced search in the web app.
 */
export function eligible(item: LibraryItem, c: PickCriteria = {}): boolean {
  if (item.kind !== 'game') return false;
  if (c.players !== undefined) {
    if (item.minPlayers && c.players < item.minPlayers) return false;
    if (item.maxPlayers && c.players > item.maxPlayers) return false;
  }
  if (c.minTime !== undefined && item.playingTime && item.playingTime < c.minTime) return false;
  if (c.maxTime !== undefined && item.playingTime && item.playingTime > c.maxTime) return false;
  if (c.minWeight !== undefined && item.weight && complexityRank(item.weight) < complexityRank(c.minWeight)) return false;
  if (c.maxWeight !== undefined && item.weight && complexityRank(item.weight) > complexityRank(c.maxWeight)) return false;
  if (c.tags?.some((t) => !item.tags?.includes(t))) return false;
  if (c.mechanicIds?.some((id) => !item.mechanics?.some((m) => m.id === id))) return false;
  return true;
}

/** Distinct tags (by id) and mechanics (by name) of the library's games */
export function pickOptions(items: LibraryItem[], locale?: Locale): PickOptions {
  const distinct = (links: (BggLink[] | undefined)[]) => {
    const byId = new Map<number, BggLink>();
    for (const list of links) for (const l of list ?? []) byId.set(l.id, l);
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, locale));
  };
  const games = items.filter((i) => i.kind === 'game');
  const tags = [...new Set(games.flatMap((g) => g.tags ?? []))].sort();
  return { tags, mechanics: distinct(games.map((g) => g.mechanics)) };
}

/** Criteria saved before tags and mechanics became lists (`tag`, `mechanicId`), in the current shape */
export function upgradeCriteria(c: PickCriteria & { tag?: string; mechanicId?: number }): PickCriteria {
  const { tag, mechanicId, ...rest } = c;
  return {
    ...rest,
    ...(tag && !rest.tags && { tags: [tag] }),
    ...(mechanicId && !rest.mechanicIds && { mechanicIds: [mechanicId] }),
  };
}

/** Whether at least one criterion is set */
export const hasCriteria = (c: PickCriteria): boolean => Object.values(c).some((v) => v !== undefined);
