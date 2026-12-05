import type { Locale, PickCriteria, UserRole } from '@meeple-marshal/shared';
import { index, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

/** User accounts (sign-in by email magic link) */
export const users = pgTable('users', {
  id: uuid('id').primaryKey(),
  /** Lowercased */
  email: text('email').notNull().unique(),
  /** Normalized BGG username linked to the account (its library and plays were moved into the account) */
  bggUsername: text('bgg_username').unique(),
  locale: text('locale').$type<Locale>(),
  pickCriteria: jsonb('pick_criteria').$type<PickCriteria>(),
  /** `admin` may edit the shared game data (`USER_ROLES`) */
  role: text('role').$type<UserRole>().notNull().default('user'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Pending sign-in links: only the SHA-256 of the token is stored */
export const loginTokens = pgTable(
  'login_tokens',
  {
    tokenHash: text('token_hash').primaryKey(),
    email: text('email').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('login_tokens_expires_at').on(t.expiresAt)],
);

/** Open sessions: only the SHA-256 of the cookie token is stored */
export const sessions = pgTable(
  'sessions',
  {
    tokenHash: text('token_hash').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('sessions_user_id').on(t.userId)],
);
