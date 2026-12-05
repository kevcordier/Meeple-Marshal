import { DEFAULT_LOCALE, type GameDetail, type GameSummary, type Locale } from '@meeple-marshal/shared';
import type { GamesService, GameVersions } from '../src/games/games.service.js';
import type { BggClient } from '../src/library/bgg.client.js';
import {
  catalogExpansionRecord,
  catalogRecord,
  LibraryService,
  toGameDetail,
  toGameSummary,
} from '../src/library/library.service.js';
import { MemoryLibraryStore } from '../src/library/library.store.js';
import { PopularityService } from '../src/popularity/popularity.service.js';
import { MemoryPopularityStore } from '../src/popularity/popularity.store.js';

/**
 * Test helpers: what the API serves for the loaded game folders. The game.yml data goes through its database row (as
 * written by the seed, `catalogRecord`), the companion content comes from the files.
 */

/** The database row of a game as written by the seed, with its expansion rows (numbered from 1) */
function seededRecord(versions: GameVersions) {
  const expansions = versions[DEFAULT_LOCALE].summary.expansions.map(
    (e, i) => [e.id, { ...catalogExpansionRecord(versions, e.id), id: i + 1 }] as const,
  );
  return catalogRecord(versions, undefined, new Map(expansions));
}

export function servedDetail(games: GamesService, slug: string, locale: Locale = DEFAULT_LOCALE): GameDetail {
  const versions = games.all().get(slug);
  if (!versions) throw new Error(`game ${slug} not loaded`);
  return toGameDetail(seededRecord(versions), versions[locale], locale);
}

export function servedList(games: GamesService, locale: Locale = DEFAULT_LOCALE): GameSummary[] {
  return [...games.all().values()].map((v) => toGameSummary(seededRecord(v), v[locale], locale));
}

/** A library service on an in-memory store filled from the loaded game folders (as the seed does) */
export function seededLibrary(games: GamesService): LibraryService {
  const library = new LibraryService(new MemoryLibraryStore(), {} as BggClient, games, new PopularityService(new MemoryPopularityStore()));
  library.onModuleInit();
  return library;
}
