import { OnModuleDestroy } from '@nestjs/common';
import { count, gte, lt, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { gameEvents, gameEventTotals } from './popularity.schema.js';
import { type EventCount, type GameEvent, PopularityStore } from './popularity.store.js';

export class DrizzlePopularityStore extends PopularityStore implements OnModuleDestroy {
  private readonly client: postgres.Sql;
  private readonly db;

  constructor(url: string) {
    super();
    this.client = postgres(url, { max: 5 });
    this.db = drizzle(this.client, { schema: { gameEvents, gameEventTotals } });
  }

  async onModuleDestroy() {
    await this.client.end({ timeout: 5 });
  }

  async record(events: GameEvent[]) {
    if (!events.length) return;
    await this.db.insert(gameEvents).values(events.map((e) => ({ gameId: e.gameId, kind: e.kind, createdAt: e.at })));
  }

  async counts(since?: Date): Promise<EventCount[]> {
    const raw = await this.db
      .select({ gameId: gameEvents.gameId, kind: gameEvents.kind, count: count() })
      .from(gameEvents)
      .where(since ? gte(gameEvents.createdAt, since) : undefined)
      .groupBy(gameEvents.gameId, gameEvents.kind);
    if (since) return raw;
    const totals = await this.db.select().from(gameEventTotals);
    const merged = new Map<string, EventCount>();
    for (const c of [...totals, ...raw]) {
      const k = `${c.kind}\u0000${c.gameId}`;
      const m = merged.get(k) ?? { gameId: c.gameId, kind: c.kind, count: 0 };
      m.count += Number(c.count);
      merged.set(k, m);
    }
    return [...merged.values()];
  }

  async compact(before: Date) {
    return this.db.transaction(async (tx) => {
      const old = await tx
        .select({ gameId: gameEvents.gameId, kind: gameEvents.kind, count: count() })
        .from(gameEvents)
        .where(lt(gameEvents.createdAt, before))
        .groupBy(gameEvents.gameId, gameEvents.kind);
      if (!old.length) return 0;
      await tx
        .insert(gameEventTotals)
        .values(old)
        .onConflictDoUpdate({
          target: [gameEventTotals.gameId, gameEventTotals.kind],
          set: { count: sql`${gameEventTotals.count} + excluded.count` },
        });
      await tx.delete(gameEvents).where(lt(gameEvents.createdAt, before));
      return old.reduce((n, c) => n + c.count, 0);
    });
  }
}
