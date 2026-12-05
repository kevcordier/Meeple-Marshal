import { HttpStatus, Injectable } from '@nestjs/common';
import { type Account, DEFAULT_LOCALE, isSafeNext, type Locale, ME_OWNER } from '@meeple-marshal/shared';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { AppException } from '../common/i18n.js';
import { normalizeUsername } from '../library/library.service.js';
import { AuthStore, type UserRecord } from './auth.store.js';
import { Mailer } from './mailer.js';
import { SESSION_DAYS } from './session.js';

const LINK_MINUTES = 15;
/** Minimum delay between two links sent to the same address */
const THROTTLE_MS = 60_000;
/** At most `IP_LINKS` links per client IP per `IP_WINDOW_MS`, whatever the addresses (mail abuse) */
const IP_WINDOW_MS = 10 * 60_000;
const IP_LINKS = 10;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();
/** Key of an account's library and plays (BGG usernames cannot contain `:`) */
export const accountOwner = (userId: string) => `user:${userId}`;

const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');

/** Whose data a request reaches: an owner key, and the BGG username to sync its collection from */
export interface Owner {
  key: string;
  bggUsername?: string;
  /** Set when the owner is an account */
  user?: UserRecord;
}

export const toAccount = (u: UserRecord): Account => ({
  id: u.id,
  email: u.email,
  bggUsername: u.bggUsername,
  locale: u.locale,
  pickCriteria: u.pickCriteria,
  role: u.role ?? 'user',
  createdAt: u.createdAt.toISOString(),
});

@Injectable()
export class AuthService {
  /** Last link sent per email (throttle; one API instance) */
  private readonly lastSent = new Map<string, number>();
  /** Links sent per client IP in the current window (throttle; one API instance) */
  private readonly sentByIp = new Map<string, { since: number; count: number }>();

  constructor(
    private readonly store: AuthStore,
    private readonly mailer: Mailer,
    /** Base URL of the web app, for the links of the emails */
    private readonly webUrl = process.env.WEB_URL ?? 'http://localhost:5310',
    private readonly now: () => Date = () => new Date(),
    /** Emails made `admin` when they sign in (`ADMIN_EMAILS`, comma-separated) */
    adminEmails = process.env.ADMIN_EMAILS ?? '',
  ) {
    this.admins = new Set(adminEmails.split(',').map(normalizeEmail).filter(Boolean));
  }

  private readonly admins: Set<string>;

  /**
   * Emails a single-use sign-in link. Silent when throttled (per address, and per client `ip`), so that the answer
   * never tells whether an address has an account.
   */
  async requestLink(email: string, locale: Locale = DEFAULT_LOCALE, next?: string, ip?: string): Promise<void> {
    const address = normalizeEmail(email);
    const now = this.now();
    const t = now.getTime();
    // Forget the ended throttles (maps in insertion order, so the oldest come first)
    for (const [k, sent] of this.lastSent) if (t - sent >= THROTTLE_MS) this.lastSent.delete(k); else break;
    for (const [k, w] of this.sentByIp) if (t - w.since >= IP_WINDOW_MS) this.sentByIp.delete(k); else break;
    if (this.lastSent.has(address)) return;
    if (ip) {
      const w = this.sentByIp.get(ip) ?? { since: t, count: 0 };
      if (w.count >= IP_LINKS) return;
      w.count++;
      this.sentByIp.set(ip, w);
    }
    this.lastSent.set(address, t);

    await this.store.purgeExpired(now);
    const token = newToken();
    await this.store.addLoginToken({
      tokenHash: hash(token),
      email: address,
      expiresAt: new Date(now.getTime() + LINK_MINUTES * 60_000),
    });
    const url = new URL('/auth/verify', this.webUrl);
    url.searchParams.set('token', token);
    if (isSafeNext(next)) url.searchParams.set('next', next);
    await this.mailer.sendLoginLink(address, url.toString(), locale);
  }

  /** Exchanges a sign-in link token for a session; the account is created on first sign-in */
  async verify(token: string): Promise<{ token: string; user: UserRecord }> {
    const now = this.now();
    const link = await this.store.takeLoginToken(hash(token));
    if (!link || link.expiresAt <= now) throw new AppException(HttpStatus.BAD_REQUEST, 'invalidLoginLink');

    let user = await this.store.findUser({ email: link.email });
    if (!user) {
      user = { id: randomUUID(), email: link.email, createdAt: now };
      if (this.admins.has(user.email)) user.role = 'admin';
      await this.store.saveUser(user);
    } else if (this.admins.has(user.email) && user.role !== 'admin') {
      user = { ...user, role: 'admin' };
      await this.store.saveUser(user);
    }
    const session = newToken();
    await this.store.addSession({
      tokenHash: hash(session),
      userId: user.id,
      expiresAt: new Date(now.getTime() + SESSION_DAYS * 24 * 3600 * 1000),
    });
    return { token: session, user };
  }

  /** The signed-in user, if the session token is valid */
  async user(token?: string): Promise<UserRecord | undefined> {
    if (!token) return undefined;
    const session = await this.store.findSession(hash(token));
    if (!session || session.expiresAt <= this.now()) return undefined;
    return this.store.findUser({ id: session.userId });
  }

  /** The signed-in user, 401 otherwise */
  async requireUser(token?: string): Promise<UserRecord> {
    const user = await this.user(token);
    if (!user) throw new AppException(HttpStatus.UNAUTHORIZED, 'unauthenticated');
    return user;
  }

  /** The signed-in user when it is an admin: 401 when signed out, 403 for another role */
  async requireAdmin(token?: string): Promise<UserRecord> {
    const user = await this.requireUser(token);
    if (user.role !== 'admin') throw new AppException(HttpStatus.FORBIDDEN, 'adminOnly');
    return user;
  }

  async logout(token?: string): Promise<void> {
    if (token) await this.store.deleteSession(hash(token));
  }

  /**
   * Owner reached by a `:username` route parameter: `@me` is the signed-in account; a BGG username linked to an
   * account is only reachable by that account; any other username is anonymous data.
   */
  async resolveOwner(username: string, token?: string): Promise<Owner> {
    if (username.trim() === ME_OWNER) {
      const user = await this.requireUser(token);
      return { key: accountOwner(user.id), bggUsername: user.bggUsername, user };
    }
    const name = normalizeUsername(username);
    const owner = await this.store.findUser({ bggUsername: name });
    if (!owner) return { key: name, bggUsername: name };
    const user = await this.user(token);
    if (user?.id !== owner.id) throw new AppException(HttpStatus.FORBIDDEN, 'ownerClaimed', { username: name });
    return { key: accountOwner(user.id), bggUsername: name, user };
  }

  findUserByBggUsername(bggUsername: string) {
    return this.store.findUser({ bggUsername: normalizeUsername(bggUsername) });
  }

  saveUser(user: UserRecord) {
    return this.store.saveUser(user);
  }

  deleteUser(id: string) {
    return this.store.deleteUser(id);
  }
}
