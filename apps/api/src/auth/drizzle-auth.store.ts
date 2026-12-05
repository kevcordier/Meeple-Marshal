import { OnModuleDestroy } from '@nestjs/common';
import { eq, lte, type SQL } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { upgradeCriteria } from '@meeple-marshal/shared';
import { loginTokens, sessions, users } from './auth.schema.js';
import { AuthStore, type LoginTokenRecord, type SessionRecord, type UserQuery, type UserRecord } from './auth.store.js';

const nullable = <T>(v: T | null): T | undefined => v ?? undefined;

export class DrizzleAuthStore extends AuthStore implements OnModuleDestroy {
  private readonly client: postgres.Sql;
  private readonly db;

  constructor(url: string) {
    super();
    this.client = postgres(url, { max: 5 });
    this.db = drizzle(this.client);
  }

  async onModuleDestroy() {
    await this.client.end({ timeout: 5 });
  }

  async findUser(query: UserQuery): Promise<UserRecord | undefined> {
    const where: SQL =
      'id' in query
        ? eq(users.id, query.id)
        : 'email' in query
          ? eq(users.email, query.email)
          : eq(users.bggUsername, query.bggUsername);
    const [row] = await this.db.select().from(users).where(where);
    if (!row) return undefined;
    return {
      id: row.id,
      email: row.email,
      bggUsername: nullable(row.bggUsername),
      locale: nullable(row.locale),
      // Rows saved before tags and mechanics became lists keep their filters
      pickCriteria: row.pickCriteria ? upgradeCriteria(row.pickCriteria) : undefined,
      role: row.role === 'user' ? undefined : row.role,
      createdAt: row.createdAt,
    };
  }

  async saveUser(user: UserRecord) {
    const values = {
      email: user.email,
      bggUsername: user.bggUsername ?? null,
      locale: user.locale ?? null,
      pickCriteria: user.pickCriteria ?? null,
      role: user.role ?? 'user',
    };
    await this.db
      .insert(users)
      .values({ id: user.id, createdAt: user.createdAt, ...values })
      .onConflictDoUpdate({ target: users.id, set: values });
  }

  async deleteUser(id: string) {
    await this.db.delete(users).where(eq(users.id, id));
  }

  async addLoginToken(token: LoginTokenRecord) {
    await this.db.insert(loginTokens).values(token);
  }

  async takeLoginToken(tokenHash: string) {
    const [row] = await this.db.delete(loginTokens).where(eq(loginTokens.tokenHash, tokenHash)).returning();
    return row;
  }

  async addSession(session: SessionRecord) {
    await this.db.insert(sessions).values(session);
  }

  async findSession(tokenHash: string) {
    const [row] = await this.db.select().from(sessions).where(eq(sessions.tokenHash, tokenHash));
    return row;
  }

  async deleteSession(tokenHash: string) {
    await this.db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  }

  async purgeExpired(now: Date) {
    await this.db.delete(loginTokens).where(lte(loginTokens.expiresAt, now));
    await this.db.delete(sessions).where(lte(sessions.expiresAt, now));
  }
}
