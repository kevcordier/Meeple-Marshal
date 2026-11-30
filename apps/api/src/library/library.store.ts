import type { LibraryItem, ManualSelection } from '@ubc/shared';

export interface StoredLibrary {
  username: string;
  syncedAt?: Date;
  bggItems: LibraryItem[];
  manual: ManualSelection;
}

export const emptyLibrary = (username: string): StoredLibrary => ({
  username,
  bggItems: [],
  manual: { games: [], expansions: {} },
});

/** Token d'injection : implémenté en mémoire ou sur PostgreSQL (Drizzle). */
export abstract class LibraryStore {
  abstract get(username: string): Promise<StoredLibrary | undefined>;
  abstract replaceBggItems(username: string, items: LibraryItem[], syncedAt: Date): Promise<void>;
  abstract saveManual(username: string, manual: ManualSelection): Promise<void>;
}

export class MemoryLibraryStore extends LibraryStore {
  private data = new Map<string, StoredLibrary>();

  async get(username: string) {
    const lib = this.data.get(username);
    return lib && structuredClone(lib);
  }

  async replaceBggItems(username: string, items: LibraryItem[], syncedAt: Date) {
    const lib = this.data.get(username) ?? emptyLibrary(username);
    this.data.set(username, { ...lib, bggItems: structuredClone(items), syncedAt });
  }

  async saveManual(username: string, manual: ManualSelection) {
    const lib = this.data.get(username) ?? emptyLibrary(username);
    this.data.set(username, { ...lib, manual: structuredClone(manual) });
  }
}
