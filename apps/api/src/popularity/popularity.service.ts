import { Injectable, Logger } from '@nestjs/common';
import {
  type PopularityCounts,
  type PopularityEntry,
  type PopularityEvent,
  type PopularityPeriod,
  type PopularityScores,
  POPULARITY_WINDOW_DAYS,
  popularityScore,
} from '@meeple-marshal/shared';
import { PopularityStore } from './popularity.store.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Longest rolling window: compacting more recent events would corrupt it */
export const MIN_KEEP_DAYS = Math.max(...Object.values(POPULARITY_WINDOW_DAYS));

/** Start of the rolling window of `period` ending at `now`; undefined for "all" */
export function windowStart(period: PopularityPeriod, now: Date): Date | undefined {
  return period === 'all' ? undefined : new Date(now.getTime() - POPULARITY_WINDOW_DAYS[period] * DAY_MS);
}

/**
 * Popularity score of the games: anonymous activity events (page views, library adds, plays) aggregated on read over
 * rolling windows (ADR-027).
 */
@Injectable()
export class PopularityService {
  private readonly logger = new Logger(PopularityService.name);

  constructor(private readonly store: PopularityStore) {}

  /**
   * Records one event of `kind` per distinct game id. Never throws: a popularity write must not break a library sync
   * or a play.
   */
  async record(kind: PopularityEvent, gameIds: string[], at: Date = new Date()): Promise<void> {
    const ids = [...new Set(gameIds.filter(Boolean))];
    if (!ids.length) return;
    try {
      await this.store.record(ids.map((gameId) => ({ gameId, kind, at })));
    } catch (err) {
      this.logger.error(`popularity event "${kind}" not recorded: ${(err as Error).message}`);
    }
  }

  /** Scores of the games with at least one event in the window of `period`, highest first (then by id) */
  async scores(period: PopularityPeriod, now: Date = new Date()): Promise<PopularityScores> {
    const since = windowStart(period, now);
    const byGame = new Map<string, PopularityCounts>();
    for (const c of await this.store.counts(since)) {
      const counts = byGame.get(c.gameId) ?? {};
      counts[c.kind] = (counts[c.kind] ?? 0) + c.count;
      byGame.set(c.gameId, counts);
    }
    const entries: PopularityEntry[] = [...byGame].map(([id, c]) => ({
      id,
      score: popularityScore(c),
      views: c.view ?? 0,
      libraryAdds: c.library ?? 0,
      plays: c.play ?? 0,
    }));
    entries.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
    return { period, since: since?.toISOString(), entries };
  }

  /**
   * Folds the events older than `keepDays` days into the all-time totals (`pnpm db:compact-popularity`).
   * `keepDays` below the longest rolling window is rejected. Returns the number of events folded.
   */
  async compact(now: Date = new Date(), keepDays = MIN_KEEP_DAYS): Promise<number> {
    if (!Number.isFinite(keepDays) || keepDays < MIN_KEEP_DAYS) {
      throw new RangeError(`keepDays must be at least ${MIN_KEEP_DAYS} (the longest rolling window)`);
    }
    return this.store.compact(new Date(now.getTime() - keepDays * DAY_MS));
  }
}
