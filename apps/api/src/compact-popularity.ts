import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { Logger } from '@nestjs/common';
import { DrizzlePopularityStore } from './popularity/drizzle-popularity.store.js';
import { MIN_KEEP_DAYS, PopularityService } from './popularity/popularity.service.js';

/**
 * Compaction of the popularity events (`pnpm db:compact-popularity [--keep-days 30]`): the events older than
 * `--keep-days` days (default and minimum: the longest rolling window, 30 days) are folded into the all-time totals
 * (`game_event_totals`) and deleted, so the `game_events` table stays small. Scores are unchanged. Meant to be run
 * periodically (e.g. a daily cron on the host).
 */

// .env at the monorepo root (read natively by Node >= 22)
const envFile = resolve(import.meta.dirname, '../../../.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const logger = new Logger('CompactPopularity');

async function compact(): Promise<number> {
  const { values } = parseArgs({ options: { 'keep-days': { type: 'string', default: String(MIN_KEEP_DAYS) } } });
  const keepDays = Number(values['keep-days']);
  if (!Number.isInteger(keepDays) || keepDays < MIN_KEEP_DAYS) {
    logger.error(`--keep-days must be an integer of at least ${MIN_KEEP_DAYS} (the longest rolling window)`);
    return 1;
  }
  const url = process.env.DATABASE_URL;
  if (!url) {
    logger.error('DATABASE_URL is not set: nothing to compact (the in-memory storage lives in the API process)');
    return 1;
  }
  const store = new DrizzlePopularityStore(url);
  try {
    const folded = await new PopularityService(store).compact(new Date(), keepDays);
    logger.log(`${folded} popularity event(s) older than ${keepDays} days folded into the all-time totals`);
    return 0;
  } finally {
    await store.onModuleDestroy();
  }
}

process.exitCode = await compact();
