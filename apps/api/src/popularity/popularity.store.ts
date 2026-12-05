import type { PopularityEvent } from '@meeple-marshal/shared';

/** One activity event */
export interface GameEvent {
  gameId: string;
  kind: PopularityEvent;
  at: Date;
}

/** Number of events of a game and kind */
export interface EventCount {
  gameId: string;
  kind: PopularityEvent;
  count: number;
}

/** Injection token: implemented in memory or on PostgreSQL (Drizzle) */
export abstract class PopularityStore {
  abstract record(events: GameEvent[]): Promise<void>;
  /**
   * Event counts per game and kind: the raw events at or after `since`; without `since`, all raw events plus the
   * compacted totals.
   */
  abstract counts(since?: Date): Promise<EventCount[]>;
  /**
   * Folds the events strictly older than `before` into the totals and deletes them, atomically.
   * Returns the number of events folded.
   */
  abstract compact(before: Date): Promise<number>;
}

const key = (gameId: string, kind: PopularityEvent) => `${kind}\u0000${gameId}`;

export class MemoryPopularityStore extends PopularityStore {
  private events: GameEvent[] = [];
  private totals = new Map<string, EventCount>();

  async record(events: GameEvent[]) {
    this.events.push(...events.map((e) => ({ ...e, at: new Date(e.at) })));
  }

  async counts(since?: Date) {
    const counts = new Map<string, EventCount>();
    const add = (gameId: string, kind: PopularityEvent, n: number) => {
      const k = key(gameId, kind);
      const c = counts.get(k) ?? { gameId, kind, count: 0 };
      c.count += n;
      counts.set(k, c);
    };
    if (!since) for (const t of this.totals.values()) add(t.gameId, t.kind, t.count);
    for (const e of this.events) if (!since || e.at >= since) add(e.gameId, e.kind, 1);
    return [...counts.values()];
  }

  async compact(before: Date) {
    const old = this.events.filter((e) => e.at < before);
    for (const e of old) {
      const k = key(e.gameId, e.kind);
      const t = this.totals.get(k) ?? { gameId: e.gameId, kind: e.kind, count: 0 };
      t.count++;
      this.totals.set(k, t);
    }
    this.events = this.events.filter((e) => e.at >= before);
    return old.length;
  }
}
