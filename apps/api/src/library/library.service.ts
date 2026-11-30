import { Injectable } from '@nestjs/common';
import { DEFAULT_LOCALE, type Library, type LibraryItem, type Locale, type ManualSelection } from '@ubc/shared';
import { GamesService } from '../games/games.service.js';
import { BggClient } from './bgg.client.js';
import { emptyLibrary, LibraryStore, StoredLibrary } from './library.store.js';

export const normalizeUsername = (u: string) => u.trim().toLowerCase();

@Injectable()
export class LibraryService {
  constructor(
    private readonly store: LibraryStore,
    private readonly bgg: BggClient,
    private readonly games: GamesService,
  ) {}

  async get(username: string, locale: Locale = DEFAULT_LOCALE): Promise<Library> {
    const key = normalizeUsername(username);
    return this.view((await this.store.get(key)) ?? emptyLibrary(key), locale);
  }

  async syncBgg(username: string, locale?: Locale): Promise<Library> {
    const key = normalizeUsername(username);
    const items = await this.bgg.fetchCollection(username.trim());
    await this.store.replaceBggItems(key, items, new Date());
    return this.get(key, locale);
  }

  /** Ajoute/retire un jeu du catalogue, et fixe les extensions possédées choisies à la main. */
  async setManual(
    username: string,
    slug: string,
    owned: boolean,
    expansions?: string[],
    locale?: Locale,
  ): Promise<Library> {
    const key = normalizeUsername(username);
    const game = this.games.get(slug);
    if (expansions) this.games.assertExpansions(game, expansions);
    const lib = (await this.store.get(key)) ?? emptyLibrary(key);
    const manual: ManualSelection = structuredClone(lib.manual);
    const set = new Set(manual.games);
    if (owned) set.add(slug);
    else set.delete(slug);
    manual.games = [...set].sort();
    if (expansions) manual.expansions[slug] = expansions;
    if (!owned) delete manual.expansions[slug];
    await this.store.saveManual(key, manual);
    return this.get(key, locale);
  }

  /** Fusionne BGG + sélection manuelle et fait le lien avec le catalogue games/. */
  private view(lib: StoredLibrary, locale: Locale): Library {
    const catalog = this.games.list(locale);
    const byBggId = new Map(catalog.filter((g) => g.bggId).map((g) => [g.bggId!, g]));
    const items: LibraryItem[] = lib.bggItems.map((i) => ({
      ...i,
      slug: i.bggId ? byBggId.get(i.bggId)?.slug : undefined,
    }));
    const present = new Set(items.map((i) => i.slug).filter(Boolean));

    for (const slug of lib.manual.games) {
      const g = catalog.find((c) => c.slug === slug);
      if (!g || present.has(slug)) continue;
      items.push({
        bggId: g.bggId,
        kind: 'game',
        source: 'manual',
        name: g.name,
        minPlayers: g.players.min,
        maxPlayers: g.players.max,
        playingTime: g.duration.max,
        slug,
      });
    }

    const ownedBgg = new Set(lib.bggItems.filter((i) => i.kind === 'expansion').map((i) => i.bggId));
    const ownedExpansions: Record<string, string[]> = {};
    for (const g of catalog) {
      const owned = new Set(lib.manual.expansions[g.slug] ?? []);
      for (const e of g.expansions) if (e.bggId && ownedBgg.has(e.bggId)) owned.add(e.id);
      if (owned.size) ownedExpansions[g.slug] = [...owned];
    }

    items.sort((a, b) => a.name.localeCompare(b.name, locale));
    return { username: lib.username, syncedAt: lib.syncedAt?.toISOString(), items, ownedExpansions };
  }
}
