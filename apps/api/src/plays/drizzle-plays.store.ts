import { OnModuleDestroy } from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { plays } from './plays.schema.js';
import { PlaysStore, StoredPlay } from './plays.store.js';

const nullable = <T>(v: T | null): T | undefined => v ?? undefined;

export class DrizzlePlaysStore extends PlaysStore implements OnModuleDestroy {
  private readonly client: postgres.Sql;
  private readonly db;

  constructor(url: string) {
    super();
    this.client = postgres(url, { max: 5 });
    this.db = drizzle(this.client, { schema: { plays } });
  }

  async onModuleDestroy() {
    await this.client.end({ timeout: 5 });
  }

  async list(username: string, slug?: string): Promise<StoredPlay[]> {
    const where = slug ? and(eq(plays.username, username), eq(plays.slug, slug)) : eq(plays.username, username);
    const rows = await this.db.select().from(plays).where(where).orderBy(desc(plays.playedAt));
    return rows.map((r) => ({
      id: r.id,
      username: r.username,
      slug: r.slug,
      playedAt: r.playedAt,
      durationMinutes: nullable(r.durationMinutes),
      expansions: r.expansions,
      players: r.players,
      notes: nullable(r.notes),
    }));
  }

  async add(play: StoredPlay) {
    await this.db.insert(plays).values(play);
  }

  async delete(username: string, id: string) {
    const deleted = await this.db
      .delete(plays)
      .where(and(eq(plays.username, username), eq(plays.id, id)))
      .returning({ id: plays.id });
    return deleted.length > 0;
  }

  async moveOwner(from: string, to: string) {
    await this.db.update(plays).set({ username: to }).where(eq(plays.username, from));
  }

  async deleteOwner(username: string) {
    await this.db.delete(plays).where(eq(plays.username, username));
  }
}
