import type { PopularityEvent } from '@meeple-marshal/shared';
import { bigint, index, integer, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';

/**
 * Anonymous activity log of the popularity score (no owner: nothing to purge on account deletion).
 * Append-only; events older than the longest rolling window are folded into `game_event_totals` by
 * `pnpm db:compact-popularity`.
 */
export const gameEvents = pgTable(
  'game_events',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    gameId: text('game_id').notNull(),
    kind: text('kind').$type<PopularityEvent>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('game_events_created_at').on(t.createdAt), index('game_events_game_id').on(t.gameId)],
);

/** Compacted events: all-time count per game and kind of the events removed from `game_events` */
export const gameEventTotals = pgTable(
  'game_event_totals',
  {
    gameId: text('game_id').notNull(),
    kind: text('kind').$type<PopularityEvent>().notNull(),
    count: integer('count').notNull(),
  },
  (t) => [primaryKey({ columns: [t.gameId, t.kind] })],
);
