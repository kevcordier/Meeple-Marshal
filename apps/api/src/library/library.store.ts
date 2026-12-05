import type { BggDetails, BggLink, Complexity, GameRelationType, LibraryItemKind, Locale, ManualSelection } from '@meeple-marshal/shared';
import type { RelationSource } from './library.schema.js';

/** Data of `games/<slug>/game.yml` (and its translations) kept on a game row */
export interface CatalogData {
  slug: string;
  /** Language of the game files */
  lang: Locale;
  age?: number;
  solo: boolean;
  /** "YYYY", "YYYY-MM" or "YYYY-MM-DD" */
  released?: string;
  description?: string;
  website?: string;
  melodiceUrl?: string;
  designers: string[];
  developers: string[];
  artists: string[];
  publishers: string[];
  /** Expansions of the game (`games_relations` links of type `expansion`), in game.yml order */
  expansions: ExpansionRecord[];
  /** App locales the game is available in (its language + translated texts or rules) */
  locales: Locale[];
  /** game.yml texts in each app locale (translated when the game has the translation) */
  texts: Partial<Record<Locale, CatalogTexts>>;
}

/** The translatable game.yml data in one app locale */
export interface CatalogTexts {
  name: string;
  description?: string;
  website?: string;
  /** Language the texts are written in: the requested one when translated, else the game's language */
  locale?: Locale;
}

/**
 * An expansion link (`games_relations`, type `expansion`): an expansion of a catalogue game, a row of kind `expansion`. Only `id`
 * is written with the game; the other fields are read from the expansion row.
 */
export interface ExpansionRecord {
  /** Row id of the expansion */
  id: number;
  bggId?: number;
  /** Game id of the expansion row: the expansion slug of game.yml, referenced by the content conditions */
  slug: string;
  name: string;
  year?: number;
  thumbnail?: string;
  /** Name in each app locale (game.yml translations) */
  names: Partial<Record<Locale, string>>;
}

/**
 * A row of the `games` table: a game or an expansion, shared by every library. BGG data, completed by the
 * game.yml data (`catalog`) when the app supports the game.
 */
export interface GameRecord {
  /** Row id, set by the store */
  id?: number;
  /** Absent for a catalogue game without BGG id */
  bggId?: number;
  /**
   * Game id, unique: the `games/` folder name of a catalogue game, else `<bgg-name>-<year>` generated when the BGG
   * item is first saved (see `bggSlug`). Absent on rows saved before ids existed, until their next BGG save.
   */
  slug?: string;
  kind: LibraryItemKind;
  name: string;
  year?: number;
  minPlayers?: number;
  maxPlayers?: number;
  playingTime?: number;
  minPlayTime?: number;
  maxPlayTime?: number;
  weight?: Complexity;
  /** BGG overall rank */
  rank?: number;
  thumbnail?: string;
  /** Tag ids (`tags` relation) */
  tags: string[];
  /** BGG mechanics (`mechanics` relation) */
  mechanics: BggLink[];
  /** Full BGG data (`thing` endpoint), absent until the item is synced or imported again */
  bgg?: BggDetails;
  catalog?: CatalogData;
  /** Name in each app locale, for an expansion of a catalogue game (a catalogue game has its `catalog.texts`) */
  names?: Partial<Record<Locale, string>>;
  /**
   * Expansions of a game without catalogue data (`games_relations` links of type `expansion`), in link order; absent when none.
   * A catalogue game has its `catalog.expansions` instead.
   */
  expansions?: ExpansionRecord[];
}

export interface StoredLibrary {
  username: string;
  syncedAt?: Date;
  /** Rows (`GameRecord.id`) owned on BGG */
  owned: number[];
  manual: ManualSelection;
  /** Favourite game slugs, owned or not */
  favorites: string[];
}

/** The lists of a library a user edits by hand */
export type LibraryLists = Pick<StoredLibrary, 'manual' | 'favorites'>;

export const emptyLibrary = (username: string): StoredLibrary => ({
  username,
  owned: [],
  manual: { games: [], expansions: {} },
  favorites: [],
});

export interface GameQuery {
  ids?: number[];
  bggIds?: number[];
  slugs?: string[];
  /** Games linking to any of these expansion rows (their base games) */
  expansionIds?: number[];
}

/** An expansion link (`games_relations`, type `expansion`) by row ids */
export interface ExpansionLink {
  gameId: number;
  expansionId: number;
}

/** A link of the `games_relations` relation by row ids: `gameId` is a `type` of `relatedId` */
export interface RelationLink {
  gameId: number;
  relatedId: number;
  type: GameRelationType;
  source: RelationSource;
}

/** A relation of a game as read for its page: the link and the row at its other end */
export interface RelationRecord {
  type: GameRelationType;
  /** false: the game is a `type` of `other`; true: `other` is a `type` of the game */
  reverse: boolean;
  other: GameRecord;
}

/** Injection token: implemented in memory or on PostgreSQL (Drizzle). */
export abstract class LibraryStore {
  /**
   * False for a storage emptied at every start (in memory): it is filled from `games/` at start-up, since no seed
   * script can reach it. A persistent storage is filled by `pnpm db:seed` only.
   */
  abstract readonly persistent: boolean;
  abstract get(username: string): Promise<StoredLibrary | undefined>;
  /** Replaces the games owned on BGG by a user */
  abstract replaceOwned(username: string, ids: number[], syncedAt: Date): Promise<void>;
  /**
   * Replaces the manual selection and favourites of a user by `change(current)`, atomically: two concurrent updates
   * never lose one another (read and write under a row lock)
   */
  abstract updateLists(username: string, change: (current: LibraryLists) => LibraryLists): Promise<void>;
  /** Deletes a library (its owned games and manual selection) */
  abstract deleteLibrary(username: string): Promise<void>;
  /** Games matching any of the given ids, BGG ids or slugs */
  abstract findGames(query: GameQuery): Promise<GameRecord[]>;
  /** Every BGG game the app does not support (rows of kind `game` with a BGG id and no catalogue data) */
  abstract listBggGames(): Promise<GameRecord[]>;
  /** Every game the app supports (rows with catalogue data, written by the seed) */
  abstract listCatalogGames(): Promise<GameRecord[]>;
  /** Inserts the records without `id`, replaces the others (with their tags, mechanics and texts); returns them with their id */
  abstract upsertGames(records: GameRecord[]): Promise<GameRecord[]>;
  /** Adds expansion links (`games_relations` expansion) after the existing links of each game; a link already there is kept */
  abstract linkExpansions(links: ExpansionLink[]): Promise<void>;
  /** Relations of a row, both ways (`games_relations` links from and to it) */
  abstract findRelations(id: number): Promise<RelationRecord[]>;
  /**
   * Replaces the game.yml relations (source `catalog`) of the games `gameIds` (every game when absent) by `links`.
   * A link replaces the BGG one of the same pair; a pair related by an admin (whichever way) keeps that relation.
   */
  abstract replaceCatalogRelations(links: RelationLink[], gameIds?: number[]): Promise<void>;
  /** Adds BGG relations (source `bgg`); a pair already linked (by game.yml or BGG) keeps its link */
  abstract addBggRelations(links: RelationLink[]): Promise<void>;
  /**
   * Sets the relation of a pair of rows (source `admin`), replacing any relation between them, whichever way.
   * Returns false, writing nothing, when the two rows are linked as expansion and base game (or a row is missing).
   */
  abstract setRelation(link: RelationLink): Promise<boolean>;
  /**
   * Removes the catalogue data of every row but `keep` (games gone from `games/`): rows without BGG id are deleted,
   * the others keep their BGG data.
   */
  abstract detachCatalog(keep: number[]): Promise<void>;
  /** Deletes the expansion rows without BGG id that no game links to any more (expansions gone from game.yml) */
  abstract deleteOrphanExpansions(): Promise<void>;
}

const matches = (g: GameRecord, q: GameQuery) =>
  (g.id !== undefined && !!q.ids?.includes(g.id)) ||
  (g.bggId !== undefined && !!q.bggIds?.includes(g.bggId)) ||
  (g.slug !== undefined && !!q.slugs?.includes(g.slug)) ||
  !!(g.catalog?.expansions ?? g.expansions)?.some((e) => q.expansionIds?.includes(e.id));

export class MemoryLibraryStore extends LibraryStore {
  readonly persistent = false;
  private data = new Map<string, StoredLibrary>();
  private games = new Map<number, GameRecord>();
  /** `games_relations` rows, by `<gameId>:<relatedId>` (one per ordered pair) */
  private relations = new Map<string, RelationLink>();
  private nextId = 1;

  async get(username: string) {
    const lib = this.data.get(username);
    return lib && structuredClone(lib);
  }

  async replaceOwned(username: string, ids: number[], syncedAt: Date) {
    const lib = this.data.get(username) ?? emptyLibrary(username);
    this.data.set(username, { ...lib, owned: [...ids], syncedAt });
  }

  async updateLists(username: string, change: (current: LibraryLists) => LibraryLists) {
    const lib = this.data.get(username) ?? emptyLibrary(username);
    const { manual, favorites } = change(structuredClone({ manual: lib.manual, favorites: lib.favorites }));
    this.data.set(username, { ...lib, manual: structuredClone(manual), favorites: [...favorites] });
  }

  async saveFavorites(username: string, favorites: string[]) {
    const lib = this.data.get(username) ?? emptyLibrary(username);
    this.data.set(username, { ...lib, favorites: [...favorites] });
  }

  async deleteLibrary(username: string) {
    this.data.delete(username);
  }

  async findGames(query: GameQuery) {
    return [...this.games.values()].filter((g) => matches(g, query)).map((g) => this.hydrate(g));
  }

  async listBggGames() {
    return [...this.games.values()]
      .filter((g) => g.kind === 'game' && g.bggId !== undefined && !g.catalog)
      .map((g) => this.hydrate(g));
  }

  async listCatalogGames() {
    return [...this.games.values()].filter((g) => !!g.catalog).map((g) => this.hydrate(g));
  }

  /** A copy of a row, its expansion links filled from the expansion rows (as the relation is read in a database) */
  private hydrate(g: GameRecord): GameRecord {
    const copy = structuredClone(g);
    const fill = (links: ExpansionRecord[]) =>
      links.flatMap(({ id }) => {
        const e = this.games.get(id);
        return e?.slug ? [expansionRecord(e)] : [];
      });
    if (copy.catalog) copy.catalog.expansions = fill(copy.catalog.expansions);
    else if (copy.expansions) {
      copy.expansions = fill(copy.expansions);
      if (!copy.expansions.length) delete copy.expansions;
    }
    return copy;
  }

  async upsertGames(records: GameRecord[]) {
    return records.map((r) => {
      const id = r.id ?? this.nextId++;
      const saved = { ...structuredClone(r), id };
      // Only the links are kept: the expansion data lives on the expansion rows
      const link = ({ id }: ExpansionRecord): ExpansionRecord => ({ id, slug: '', name: '', names: {} });
      if (saved.catalog) {
        saved.catalog.expansions = saved.catalog.expansions.map(link);
        delete saved.expansions;
      } else if (saved.expansions) saved.expansions = saved.expansions.map(link);
      this.games.set(id, saved);
      return this.hydrate(saved);
    });
  }

  async linkExpansions(links: ExpansionLink[]) {
    for (const { gameId, expansionId } of links) {
      const g = this.games.get(gameId);
      if (!g) continue;
      const list = g.catalog ? g.catalog.expansions : (g.expansions ??= []);
      if (!list.some((e) => e.id === expansionId)) list.push({ id: expansionId, slug: '', name: '', names: {} });
    }
  }

  async findRelations(id: number) {
    return [...this.relations.values()].flatMap((l): RelationRecord[] => {
      const reverse = l.relatedId === id;
      if (l.gameId !== id && !reverse) return [];
      const other = this.games.get(reverse ? l.gameId : l.relatedId);
      return other ? [{ type: l.type, reverse, other: this.hydrate(other) }] : [];
    });
  }

  async replaceCatalogRelations(links: RelationLink[], gameIds?: number[]) {
    for (const [key, l] of this.relations) {
      if (l.source === 'catalog' && (!gameIds || gameIds.includes(l.gameId))) this.relations.delete(key);
    }
    for (const l of links) {
      const key = `${l.gameId}:${l.relatedId}`;
      // A pair related by an admin (whichever way) keeps that relation
      const admin = (k: string) => this.relations.get(k)?.source === 'admin';
      if (admin(key) || admin(`${l.relatedId}:${l.gameId}`)) continue;
      if (this.linkable(l)) this.relations.set(key, { ...l });
    }
  }

  async setRelation(link: RelationLink) {
    const reversed = { ...link, gameId: link.relatedId, relatedId: link.gameId };
    if (!this.linkable(link) || !this.linkable(reversed)) return false;
    this.relations.delete(`${link.relatedId}:${link.gameId}`);
    this.relations.set(`${link.gameId}:${link.relatedId}`, { ...link });
    return true;
  }

  async addBggRelations(links: RelationLink[]) {
    for (const l of links) {
      const key = `${l.gameId}:${l.relatedId}`;
      if (!this.relations.has(key) && this.linkable(l)) {
        this.relations.set(key, { ...l });
      }
    }
  }

  /**
   * Both rows exist and the pair is not an expansion link: in a database, expansions and relations share the
   * `games_relations` table, one link per ordered pair
   */
  private linkable({ gameId, relatedId }: RelationLink) {
    const base = this.games.get(relatedId);
    return (
      !!base && this.games.has(gameId) && !(base.catalog?.expansions ?? base.expansions ?? []).some((e) => e.id === gameId)
    );
  }

  /** Drops the relations of a deleted row (on delete cascade in a database) */
  private dropRelations(id: number) {
    for (const [key, l] of this.relations) if (l.gameId === id || l.relatedId === id) this.relations.delete(key);
  }

  async detachCatalog(keep: number[]) {
    for (const [id, g] of this.games) {
      if (keep.includes(id) || !g.catalog) continue;
      if (g.bggId === undefined) {
        this.games.delete(id);
        this.dropRelations(id);
        for (const lib of this.data.values()) lib.owned = lib.owned.filter((o) => o !== id);
      } else {
        // The id goes with the catalogue data: another row may take it over
        delete g.catalog;
        delete g.slug;
      }
    }
  }

  async deleteOrphanExpansions() {
    const linked = new Set([...this.games.values()].flatMap((g) => (g.catalog?.expansions ?? g.expansions ?? []).map((e) => e.id)));
    for (const [id, g] of this.games) {
      if (g.kind === 'expansion' && g.bggId === undefined && !g.catalog && !linked.has(id)) {
        this.games.delete(id);
        this.dropRelations(id);
        for (const lib of this.data.values()) lib.owned = lib.owned.filter((o) => o !== id);
      }
    }
  }
}

/** The link of a game to the expansion row `e` (which has a slug) */
export function expansionRecord(e: GameRecord): ExpansionRecord {
  return {
    id: e.id!,
    bggId: e.bggId,
    slug: e.slug!,
    name: e.name,
    year: e.year,
    thumbnail: e.thumbnail,
    names: e.names ?? {},
  };
}
