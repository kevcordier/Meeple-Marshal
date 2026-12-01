import type { PickCriteria } from './api.js';
import type { Locale } from './locales.js';

/**
 * Owner given in place of a BGG username (`/api/library/:username`, `/api/plays/:username`, picker `username`)
 * to reach the data of the signed-in account.
 */
export const ME_OWNER = '@me';

/** Name of the httpOnly cookie holding the session token (set by `POST /api/auth/verify`) */
export const SESSION_COOKIE = 'ubc_session';

/**
 * Role of an account: `admin` may edit the shared game data (e.g. add relations between games). Granted by the
 * `ADMIN_EMAILS` environment variable at sign-in, or by setting `users.role` in the database.
 */
export const USER_ROLES = ['user', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** The signed-in user, as returned by `GET /api/me` */
export interface Account {
  id: string;
  email: string;
  role: UserRole;
  /** Linked BGG username (collection sync); its anonymous data was moved into the account when linked */
  bggUsername?: string;
  /** Interface language chosen by the user */
  locale?: Locale;
  /** Last picker / advanced search criteria */
  pickCriteria?: PickCriteria;
  createdAt: string;
}

/** `PATCH /api/me`: an absent field is left unchanged, `null` clears it */
export interface AccountUpdate {
  bggUsername?: string | null;
  locale?: Locale | null;
  pickCriteria?: PickCriteria | null;
}

/** `POST /api/auth/link`: sends a sign-in link by email */
export interface LoginLinkRequest {
  email: string;
  /** Path of the web app to open after signing in (must start with a single `/`) */
  next?: string;
}

/** `POST /api/auth/verify`: exchanges the token of a sign-in link for a session */
export interface LoginVerifyRequest {
  token: string;
}

/** Whether `next` is a safe in-app path to redirect to after signing in (no other origin) */
export const isSafeNext = (next: unknown): next is string =>
  typeof next === 'string' && next.length <= 512 && /^\/(?![/\\])/.test(next);
