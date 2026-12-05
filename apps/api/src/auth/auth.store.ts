import type { Locale, PickCriteria, UserRole } from '@meeple-marshal/shared';

export interface UserRecord {
  id: string;
  /** Lowercased */
  email: string;
  /** Normalized BGG username */
  bggUsername?: string;
  locale?: Locale;
  pickCriteria?: PickCriteria;
  /** Absent: `user` */
  role?: UserRole;
  createdAt: Date;
}

export interface LoginTokenRecord {
  tokenHash: string;
  email: string;
  expiresAt: Date;
}

export interface SessionRecord {
  tokenHash: string;
  userId: string;
  expiresAt: Date;
}

export type UserQuery = { id: string } | { email: string } | { bggUsername: string };

/** Injection token: in memory or on PostgreSQL (Drizzle). */
export abstract class AuthStore {
  abstract findUser(query: UserQuery): Promise<UserRecord | undefined>;
  /** Inserts or replaces the user (absent optional fields are cleared) */
  abstract saveUser(user: UserRecord): Promise<void>;
  /** Deletes the user and its sessions */
  abstract deleteUser(id: string): Promise<void>;
  abstract addLoginToken(token: LoginTokenRecord): Promise<void>;
  /** Removes the token and returns it (single use), whether expired or not */
  abstract takeLoginToken(tokenHash: string): Promise<LoginTokenRecord | undefined>;
  abstract addSession(session: SessionRecord): Promise<void>;
  abstract findSession(tokenHash: string): Promise<SessionRecord | undefined>;
  abstract deleteSession(tokenHash: string): Promise<void>;
  /** Removes the login tokens and sessions expired at `now` */
  abstract purgeExpired(now: Date): Promise<void>;
}

const matches = (u: UserRecord, q: UserQuery) =>
  'id' in q ? u.id === q.id : 'email' in q ? u.email === q.email : u.bggUsername === q.bggUsername;

export class MemoryAuthStore extends AuthStore {
  private users = new Map<string, UserRecord>();
  private tokens = new Map<string, LoginTokenRecord>();
  private sessions = new Map<string, SessionRecord>();

  async findUser(query: UserQuery) {
    const user = [...this.users.values()].find((u) => matches(u, query));
    return user && structuredClone(user);
  }

  async saveUser(user: UserRecord) {
    this.users.set(user.id, structuredClone(user));
  }

  async deleteUser(id: string) {
    this.users.delete(id);
    for (const [hash, s] of this.sessions) if (s.userId === id) this.sessions.delete(hash);
  }

  async addLoginToken(token: LoginTokenRecord) {
    this.tokens.set(token.tokenHash, { ...token });
  }

  async takeLoginToken(tokenHash: string) {
    const token = this.tokens.get(tokenHash);
    this.tokens.delete(tokenHash);
    return token;
  }

  async addSession(session: SessionRecord) {
    this.sessions.set(session.tokenHash, { ...session });
  }

  async findSession(tokenHash: string) {
    const s = this.sessions.get(tokenHash);
    return s && { ...s };
  }

  async deleteSession(tokenHash: string) {
    this.sessions.delete(tokenHash);
  }

  async purgeExpired(now: Date) {
    for (const [k, t] of this.tokens) if (t.expiresAt <= now) this.tokens.delete(k);
    for (const [k, s] of this.sessions) if (s.expiresAt <= now) this.sessions.delete(k);
  }
}
