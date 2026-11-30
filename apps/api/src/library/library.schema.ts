import type { LibraryItemKind, ManualSelection } from '@ubc/shared';
import { integer, jsonb, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';

export const libraries = pgTable('libraries', {
  username: text('username').primaryKey(),
  syncedAt: timestamp('synced_at', { withTimezone: true }),
  manual: jsonb('manual').$type<ManualSelection>().notNull().default({ games: [], expansions: {} }),
});

/** Objets importés de la collection BGG (jeux et extensions) */
export const bggItems = pgTable(
  'bgg_items',
  {
    username: text('username')
      .notNull()
      .references(() => libraries.username, { onDelete: 'cascade' }),
    bggId: integer('bgg_id').notNull(),
    kind: text('kind').$type<LibraryItemKind>().notNull(),
    name: text('name').notNull(),
    year: integer('year'),
    minPlayers: integer('min_players'),
    maxPlayers: integer('max_players'),
    playingTime: integer('playing_time'),
    thumbnail: text('thumbnail'),
  },
  (t) => [primaryKey({ columns: [t.username, t.bggId] })],
);
