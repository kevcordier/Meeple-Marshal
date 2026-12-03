import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { Logger } from '@nestjs/common';
import { GamesService } from './games/games.service.js';
import { topRankedIds } from './library/bgg-ranks.js';
import { BggClient } from './library/bgg.client.js';
import { DrizzleLibraryStore } from './library/drizzle-library.store.js';
import { LibraryService } from './library/library.service.js';
import { PopularityService } from './popularity/popularity.service.js';
import { MemoryPopularityStore } from './popularity/popularity.store.js';

/**
 * Bulk import of BGG games into the `games` table (same path as the `/import` page, one game at a time).
 *
 *   pnpm --filter api db:import-bgg --ranks ~/Downloads/boardgames_ranks.csv --top 100
 *   pnpm --filter api db:import-bgg 224517 161936
 *
 * `--ranks` reads the BGG ranks dump (https://boardgamegeek.com/data_dumps/bg_ranks). Games already in the database
 * are refreshed with the current BGG data. Needs DATABASE_URL and BGG_API_TOKEN.
 */

const envFile = resolve(import.meta.dirname, '../../../.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const logger = new Logger('ImportBgg');
/** Pause between two BGG requests, to stay under its rate limit */
const PAUSE_MS = 1500;

async function importBgg(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { ranks: { type: 'string' }, top: { type: 'string', default: '100' } },
  });
  const ids = values.ranks
    ? topRankedIds(readFileSync(values.ranks, 'utf8'), Number(values.top))
    : positionals.map(Number).filter((n) => Number.isInteger(n) && n > 0);
  if (!ids.length) {
    logger.error('Nothing to import: pass BGG ids, or --ranks <boardgames_ranks.csv> [--top 100]');
    return 1;
  }
  const url = process.env.DATABASE_URL;
  if (!url) {
    logger.error('DATABASE_URL is not set: the in-memory storage cannot be filled from a script');
    return 1;
  }
  const games = new GamesService();
  games.reload();
  const store = new DrizzleLibraryStore(url);
  const bgg = new BggClient();
  const library = new LibraryService(store, bgg, games, new PopularityService(new MemoryPopularityStore()));
  const failed: number[] = [];
  try {
    for (const [i, bggId] of ids.entries()) {
      if (i > 0) await new Promise((r) => setTimeout(r, PAUSE_MS));
      try {
        const item = bgg.parseItem(await bgg.fetchItemXml(bggId), bggId);
        if (!item) throw new Error('unknown BGG id');
        const saved = await library.saveBggItem(item);
        logger.log(`${i + 1}/${ids.length} ${saved.name} (#${bggId}, rank ${saved.rank ?? '-'})`);
      } catch (err) {
        failed.push(bggId);
        logger.error(`${i + 1}/${ids.length} #${bggId} failed: ${(err as Error).message}`);
      }
    }
  } finally {
    await store.onModuleDestroy();
  }
  logger.log(`${ids.length - failed.length}/${ids.length} game(s) imported${failed.length ? `, failed: ${failed.join(' ')}` : ''}`);
  return failed.length ? 1 : 0;
}

process.exitCode = await importBgg();
