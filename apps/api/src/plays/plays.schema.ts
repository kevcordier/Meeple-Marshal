import type { PlayPlayer } from '@ubc/shared';
import { index, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

/** Parties enregistrées (pas de clé étrangère : on peut noter une partie sans bibliothèque). */
export const plays = pgTable(
  'plays',
  {
    id: uuid('id').primaryKey(),
    username: text('username').notNull(),
    slug: text('slug').notNull(),
    playedAt: timestamp('played_at', { withTimezone: true }).notNull(),
    durationMinutes: integer('duration_minutes'),
    expansions: jsonb('expansions').$type<string[]>().notNull().default([]),
    players: jsonb('players').$type<PlayPlayer[]>().notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('plays_username_played_at').on(t.username, t.playedAt)],
);
