import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { Logger } from '@nestjs/common';
import { GamesService } from './games/games.service.js';
import { BggClient } from './library/bgg.client.js';
import { DrizzleLibraryStore } from './library/drizzle-library.store.js';
import { LibraryService } from './library/library.service.js';
import { PopularityService } from './popularity/popularity.service.js';
import { MemoryPopularityStore } from './popularity/popularity.store.js';

/**
 * Seed: overwrites the `games` table of the database with the games of the games/ folder (`pnpm db:seed`).
 * The API already inserts the missing games at start-up but never updates an existing row: run it after editing or
 * removing a game folder.
 * Nothing is written when a game folder cannot be loaded (the game would otherwise lose its catalogue data).
 */

// .env at the monorepo root (read natively by Node >= 22)
const envFile = resolve(import.meta.dirname, '../../../.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const logger = new Logger('Seed');

async function seed(): Promise<number> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    logger.error('DATABASE_URL is not set: nothing to seed (the in-memory storage is filled at API start-up)');
    return 1;
  }
  const games = new GamesService();
  games.reload();
  if (games.loadErrors.size) {
    logger.error(`Nothing written: ${games.loadErrors.size} game folder(s) could not be loaded (see above)`);
    return 1;
  }
  const store = new DrizzleLibraryStore(url);
  try {
    await new LibraryService(store, new BggClient(), games, new PopularityService(new MemoryPopularityStore())).syncCatalog(games.all());
    logger.log(`${games.all().size} game(s) from ${games.dir} written to the database`);
    return 0;
  } finally {
    await store.onModuleDestroy();
  }
}

process.exitCode = await seed();
