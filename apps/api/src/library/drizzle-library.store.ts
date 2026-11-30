import { OnModuleDestroy } from '@nestjs/common';
import type { LibraryItem, ManualSelection } from '@ubc/shared';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { bggItems, libraries } from './library.schema.js';
import { LibraryStore, StoredLibrary } from './library.store.js';

const nullable = <T>(v: T | null): T | undefined => v ?? undefined;

export class DrizzleLibraryStore extends LibraryStore implements OnModuleDestroy {
  private readonly client: postgres.Sql;
  private readonly db;

  constructor(url: string) {
    super();
    this.client = postgres(url, { max: 5 });
    this.db = drizzle(this.client, { schema: { libraries, bggItems } });
  }

  async onModuleDestroy() {
    await this.client.end({ timeout: 5 });
  }

  async get(username: string): Promise<StoredLibrary | undefined> {
    const [lib] = await this.db.select().from(libraries).where(eq(libraries.username, username));
    if (!lib) return undefined;
    const rows = await this.db.select().from(bggItems).where(eq(bggItems.username, username));
    return {
      username,
      syncedAt: nullable(lib.syncedAt),
      manual: lib.manual,
      bggItems: rows.map(
        (r): LibraryItem => ({
          bggId: r.bggId,
          kind: r.kind,
          source: 'bgg',
          name: r.name,
          year: nullable(r.year),
          minPlayers: nullable(r.minPlayers),
          maxPlayers: nullable(r.maxPlayers),
          playingTime: nullable(r.playingTime),
          thumbnail: nullable(r.thumbnail),
        }),
      ),
    };
  }

  async replaceBggItems(username: string, items: LibraryItem[], syncedAt: Date) {
    await this.db.transaction(async (tx) => {
      await tx
        .insert(libraries)
        .values({ username, syncedAt })
        .onConflictDoUpdate({ target: libraries.username, set: { syncedAt } });
      await tx.delete(bggItems).where(eq(bggItems.username, username));
      if (items.length) {
        await tx.insert(bggItems).values(
          items.map((i) => ({
            username,
            bggId: i.bggId!,
            kind: i.kind,
            name: i.name,
            year: i.year,
            minPlayers: i.minPlayers,
            maxPlayers: i.maxPlayers,
            playingTime: i.playingTime,
            thumbnail: i.thumbnail,
          })),
        );
      }
    });
  }

  async saveManual(username: string, manual: ManualSelection) {
    await this.db
      .insert(libraries)
      .values({ username, manual })
      .onConflictDoUpdate({ target: libraries.username, set: { manual } });
  }
}
