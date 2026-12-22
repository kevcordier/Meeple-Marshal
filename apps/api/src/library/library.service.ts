import { HttpStatus, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  type BaseGame,
  bggUrl,
  DEFAULT_LOCALE,
  type Expansion,
  GAME_RELATION_TYPES,
  type GameDetail,
  type GameRelationRequest,
  type GameSummary,
  type Library,
  type LibraryItem,
  type Locale,
  LOCALES,
  type ManualSelection,
  parseReleased,
  type RelatedGame,
} from '@meeple-marshal/shared';
import { AppException } from '../common/i18n.js';
import { automaChoices, type GameVersions, GamesService, type LoadedGame } from '../games/games.service.js';
import { slugify } from '../games/markdown.js';
import { PopularityService } from '../popularity/popularity.service.js';
import { BggClient, type BggItem } from './bgg.client.js';
import {
  emptyLibrary,
  type ExpansionRecord,
  expansionRecord,
  type GameRecord,
  LibraryStore,
  type RelationLink,
  type RelationRecord,
} from './library.store.js';

export const normalizeUsername = (u: string) => u.trim().toLowerCase();

/**
 * Game id of a BGG item: its name in kebab-case (as in BGG URLs) + its publication year, the convention of the
 * `games/` folders (`brass-birmingham-2018`), so that adding the game to the app later keeps its id.
 * Without year (or with a name that has no latin letter or digit), the BGG id stands in for the missing part.
 */
export function bggSlug(name: string, year: number | undefined, bggId: number): string {
  const base = slugify(name) || `bgg-${bggId}`;
  return year && year > 0 ? `${base}-${year}` : `${base}-${bggId}`;
}

/**
 * The `games` row of a catalogue game: game.yml data (and translations) over the BGG data of `existing`.
 * BGG-only data (thumbnail, mechanics) is kept; tags and complexity fall back to BGG's when game.yml has none.
 * `expansions` are the saved expansion rows by slug (see `saveCatalogExpansions`): its game.yml expansions are linked
 * in game.yml order; an expansion without row is left out.
 */
export function catalogRecord(
  versions: GameVersions,
  existing?: GameRecord,
  expansions: ReadonlyMap<string, GameRecord> = new Map(),
): GameRecord {
  const source = versions[DEFAULT_LOCALE];
  const lang = source.lang;
  const g = versions[lang].summary;
  return {
    id: existing?.id,
    bggId: g.bggId,
    slug: g.slug,
    kind: 'game',
    name: g.name,
    year: (g.released && parseReleased(g.released)?.year) || existing?.year,
    minPlayers: g.players.min,
    maxPlayers: g.players.max,
    playingTime: g.duration.max,
    minPlayTime: g.duration.min,
    maxPlayTime: g.duration.max,
    weight: g.complexity ?? existing?.weight,
    rank: existing?.rank,
    thumbnail: existing?.thumbnail,
    bgg: existing?.bgg,
    tags: g.tags.length ? g.tags : (existing?.tags ?? []),
    mechanics: existing?.mechanics ?? [],
    catalog: {
      slug: g.slug,
      lang,
      age: g.age,
      solo: g.solo,
      released: g.released,
      description: versions[lang].description,
      website: g.website,
      melodiceUrl: g.melodiceUrl,
      ...source.credits,
      expansions: g.expansions.flatMap((e) => {
        const row = expansions.get(e.id);
        return row?.slug ? [expansionRecord(row)] : [];
      }),
      locales: g.locales,
      texts: Object.fromEntries(
        LOCALES.map((l) => {
          const s = versions[l].summary;
          return [
            l,
            {
              name: s.name,
              description: versions[l].description,
              website: s.website,
              locale: s.locale,
            },
          ];
        }),
      ),
    },
  };
}

/**
 * The `games` row (kind `expansion`) of the expansion `slug` of a catalogue game: its game.yml slug and name (translated
 * in every app locale), over `existing` (its row from the BGG sync or from an earlier seed, whose BGG data is kept).
 */
export function catalogExpansionRecord(versions: GameVersions, slug: string, existing?: GameRecord): GameRecord {
  const summary = versions[versions[DEFAULT_LOCALE].lang].summary;
  const e = summary.expansions.find((x) => x.id === slug)!;
  const names = Object.fromEntries(
    LOCALES.map((l) => [l, versions[l].summary.expansions.find((x) => x.id === slug)?.name ?? e.name]),
  );
  if (existing) return { ...existing, slug, bggId: existing.bggId ?? e.bggId, names };
  return {
    bggId: e.bggId,
    slug,
    kind: 'expansion',
    name: e.name,
    tags: [],
    mechanics: [],
    names,
  };
}

/**
 * The `games` row of a BGG item. When the row is a catalogue game, its game.yml data wins: only the BGG-only data
 * (thumbnail, mechanics, full BGG data) is updated.
 */
export function bggRecord(item: LibraryItem, existing?: GameRecord): GameRecord {
  if (existing?.catalog) {
    return {
      ...existing,
      thumbnail: item.thumbnail ?? existing.thumbnail,
      mechanics: item.mechanics ?? existing.mechanics,
      bgg: item.bgg ?? existing.bgg,
      tags: existing.tags.length ? existing.tags : (item.tags ?? []),
      weight: existing.weight ?? item.weight,
      rank: item.rank,
    };
  }
  return {
    id: existing?.id,
    bggId: item.bggId,
    // Kept once given; a new row gets one from `LibraryService.withSlugs`
    slug: existing?.slug,
    kind: item.kind,
    name: item.name,
    year: item.year,
    minPlayers: item.minPlayers,
    maxPlayers: item.maxPlayers,
    playingTime: item.playingTime,
    minPlayTime: item.minPlayTime,
    maxPlayTime: item.maxPlayTime,
    weight: item.weight ?? existing?.weight,
    rank: item.rank,
    thumbnail: item.thumbnail,
    // Kept when BGG did not return the details this time (item missing from the `thing` answer)
    tags: item.tags ?? existing?.tags ?? [],
    mechanics: item.mechanics ?? existing?.mechanics ?? [],
    bgg: item.bgg ?? existing?.bgg,
    // Translated names of an expansion of a catalogue game (game.yml data)
    ...(existing?.names && { names: existing.names }),
    // Expansion links already in `games_relations` expansion, kept as they are
    ...(existing?.expansions && { expansions: existing.expansions }),
  };
}

/**
 * A library item from a `games` row, its name in `locale` when translated. The full BGG data (`bgg`) is only added
 * with `withBgg` (single item), to keep the library listings light.
 */
export function toLibraryItem(r: GameRecord, locale: Locale, withBgg = false): LibraryItem {
  const c = r.catalog;
  return {
    id: r.slug,
    bggId: r.bggId,
    kind: r.kind,
    name: c?.texts[locale]?.name ?? r.name,
    year: r.year,
    minPlayers: r.minPlayers,
    maxPlayers: r.maxPlayers,
    playingTime: r.playingTime,
    minPlayTime: r.minPlayTime,
    maxPlayTime: r.maxPlayTime,
    weight: r.weight,
    rank: r.rank,
    tags: r.tags.length ? r.tags : undefined,
    mechanics: r.mechanics.length ? r.mechanics : undefined,
    age: c?.age ?? r.bgg?.minAge,
    solo: c?.solo,
    thumbnail: r.thumbnail,
    ...(withBgg && r.bgg && { bgg: r.bgg }),
    slug: c?.slug,
  };
}

/** An expansion link of a game as shown on its page, named in `locale` */
export function toExpansion(e: ExpansionRecord, locale: Locale): Expansion {
  return {
    id: e.slug,
    name: e.names[locale] ?? e.name,
    bggId: e.bggId,
    // Its own page (`/games/<id>`) needs its BGG data
    gameId: e.bggId ? e.slug : undefined,
    year: e.year,
    thumbnail: e.thumbnail,
  };
}

/**
 * A supported game as listed by the app: every game.yml value comes from its `games` row (written by the seed).
 * `files` is the game loaded from its `games/` folder, when present: it only adds the companion features (setup,
 * score, aids, automa, theme).
 */
export function toGameSummary(r: GameRecord, files: LoadedGame | undefined, locale: Locale): GameSummary {
  const c = r.catalog!;
  const t = c.texts[locale];
  const f = files?.summary;
  const minPlayers = r.minPlayers ?? r.maxPlayers ?? 1;
  const minTime = r.minPlayTime ?? r.playingTime ?? r.maxPlayTime ?? 0;
  return {
    slug: c.slug,
    name: t?.name ?? r.name,
    bggId: r.bggId,
    players: { min: minPlayers, max: r.maxPlayers ?? minPlayers },
    duration: { min: minTime, max: r.maxPlayTime ?? r.playingTime ?? minTime },
    age: c.age,
    solo: c.solo,
    hasAutoma: f?.hasAutoma ?? false,
    features: f?.features ?? [],
    melodiceUrl: c.melodiceUrl,
    website: t?.website ?? c.website,
    bggUrl: r.bggId ? bggUrl(r.bggId) : undefined,
    bggRank: r.rank,
    complexity: r.weight,
    // Their player counts come from the game folder (not stored on the expansion rows)
    expansions: c.expansions.map((e) => {
      const players = f?.expansions.find((x) => x.id === e.slug)?.players;
      return { ...toExpansion(e, locale), ...(players && { players }) };
    }),
    hasTheme: f?.hasTheme ?? false,
    thumbnail: r.thumbnail,
    released: c.released,
    tags: r.tags,
    locale: t?.locale ?? c.lang,
    locales: c.locales,
  };
}

/**
 * The page of a supported game: game.yml data (summary, description, credits) from its `games` row, companion content
 * (setup, score, aids, rules, automas) from its `games/` folder when present.
 */
export function toGameDetail(
  r: GameRecord,
  files: LoadedGame | undefined,
  locale: Locale,
  relations: RelatedGame[] = [],
): GameDetail {
  const c = r.catalog!;
  return {
    ...toGameSummary(r, files, locale),
    relations,
    designers: c.designers,
    developers: c.developers,
    artists: c.artists,
    publishers: c.publishers,
    description: c.texts[locale]?.description ?? c.description,
    setup: files?.setup,
    score: files?.score,
    play: files?.play,
    rules: files?.rules ?? [],
    rulesLocale: files?.rulesLocale ?? c.lang,
    automas: files ? automaChoices(files) : [],
  };
}

/** Name of a row in `locale`: its game.yml translation, else its translated name, else its own name */
const nameIn = (r: GameRecord, locale: Locale) => r.catalog?.texts[locale]?.name ?? r.names?.[locale] ?? r.name;

/**
 * The relations of a game as shown on its page: related rows with a game id only, in `GAME_RELATION_TYPES` order,
 * the games it derives from before the ones deriving from it, then by year and name
 */
export function toRelatedGames(relations: RelationRecord[], locale: Locale): RelatedGame[] {
  return relations
    .filter((r) => !!r.other.slug)
    .map(
      (r): RelatedGame => ({
        type: r.type,
        reverse: r.reverse,
        id: r.other.slug!,
        name: nameIn(r.other, locale),
        year: r.other.year,
        thumbnail: r.other.thumbnail,
      }),
    )
    .sort(
      (a, b) =>
        GAME_RELATION_TYPES.indexOf(a.type) - GAME_RELATION_TYPES.indexOf(b.type) ||
        Number(a.reverse) - Number(b.reverse) ||
        (a.year ?? Infinity) - (b.year ?? Infinity) ||
        a.name.localeCompare(b.name, locale),
    );
}

/** One link per ordered pair of different rows (the first one wins) */
function uniqueLinks(links: RelationLink[]): RelationLink[] {
  const seen = new Set<string>();
  return links.filter((l) => {
    const key = `${l.gameId}:${l.relatedId}`;
    if (l.gameId === l.relatedId || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Throws a 404 when a requested expansion is not one of the game's (`expansions` of its `games` row) */
export function assertExpansions(game: Pick<GameSummary, 'slug' | 'expansions'>, expansions: string[]) {
  const known = new Set(game.expansions.map((e) => e.id));
  const unknown = expansions.filter((e) => !known.has(e));
  if (unknown.length) {
    throw new AppException(HttpStatus.NOT_FOUND, 'unknownExpansions', { slug: game.slug, ids: unknown.join(', ') });
  }
}

/** Best BGG rank first, unranked items last */
export const byRank = (a: LibraryItem, b: LibraryItem) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || 0;

@Injectable()
export class LibraryService implements OnModuleInit {
  private readonly logger = new Logger(LibraryService.name);
  /** Last copy of the games/ catalogue into an in-memory store; reads wait for it */
  private catalogSync: Promise<void> = Promise.resolve();
  /** Minimum delay between two BGG syncs of one library: a sync costs dozens of BGG requests */
  syncCooldownMs = 5 * 60_000;
  /** BGG syncs running, per library: a second request joins the running one */
  private readonly syncing = new Map<string, Promise<Library>>();

  constructor(
    private readonly store: LibraryStore,
    private readonly bgg: BggClient,
    private readonly games: GamesService,
    private readonly popularity: PopularityService,
  ) {}

  onModuleInit() {
    // games/ is the initial data of the app. An in-memory store starts empty: it gets the whole catalogue at start-up
    // and after each reload. A database only gets the games it does not have yet: rows already there are never
    // updated by the API (`pnpm db:seed` overwrites them with the files).
    const persistent = this.store.persistent;
    this.games.onReload((games) => {
      this.catalogSync = this.catalogSync
        .then(async () => {
          if (persistent) await this.insertMissingCatalog(games);
          else await this.syncCatalog(games);
        })
        .catch((err) => this.logger.error(`games/ not copied to the database: ${(err as Error).message}`));
    });
  }

  /**
   * Inserts the games/ games that have no catalogue row yet (matched by slug or BGG id); the existing catalogue rows
   * are left untouched and none is detached. Returns the slugs inserted.
   */
  async insertMissingCatalog(games: ReadonlyMap<string, GameVersions>): Promise<string[]> {
    const rows = await this.store.listCatalogGames();
    const slugs = new Set(rows.map((r) => r.catalog!.slug));
    const bggIds = new Set(rows.flatMap((r) => (r.bggId !== undefined ? [r.bggId] : [])));
    const missing = new Map(
      [...games].filter(([, v]) => {
        const { slug, bggId } = v[DEFAULT_LOCALE].summary;
        return !slugs.has(slug) && (bggId === undefined || !bggIds.has(bggId));
      }),
    );
    if (!missing.size) return [];
    await this.syncCatalog(missing, { insertOnly: true });
    this.logger.log(`${missing.size} game(s) from games/ added to the database: ${[...missing.keys()].join(', ')}`);
    return [...missing.keys()];
  }

  /**
   * Writes the games/ catalogue into the store (the seed): one row per game, merged with the BGG data it already has;
   * the rows of games removed from games/ lose their catalogue data. `insertOnly` (games without catalogue row only)
   * keeps the other catalogue rows as they are.
   */
  async syncCatalog(games: ReadonlyMap<string, GameVersions>, { insertOnly = false } = {}) {
    const all = [...games.values()];
    const summaries = all.map((v) => v[DEFAULT_LOCALE].summary);
    const existing = await this.store.findGames({
      bggIds: summaries.flatMap((s) => (s.bggId ? [s.bggId] : [])),
      slugs: summaries.map((s) => s.slug),
    });
    const records = all.map((versions) => {
      const { slug, bggId } = versions[DEFAULT_LOCALE].summary;
      // A BGG id match wins over a slug match (the game got a BGG id since its last copy)
      const row =
        (bggId !== undefined && existing.find((e) => e.bggId === bggId)) ||
        existing.find((e) => e.slug === slug && (e.bggId === undefined || e.bggId === bggId));
      return { versions, row: row || undefined };
    });
    const expansions = await this.saveCatalogExpansions(all);
    const rows = records.map(({ versions, row }) => catalogRecord(versions, row, expansions));
    // Free the slugs of the rows not reused (games removed or moved to another row) before writing
    const reused = new Set(rows.flatMap((r) => (r.id ? [r.id] : [])));
    if (!insertOnly) await this.store.detachCatalog([...reused]);
    // A BGG row whose generated id is now the folder name of another game gives it up (a new one is generated)
    const claimed = new Set(rows.map((r) => r.slug));
    const displaced = existing.filter((e) => !e.catalog && !reused.has(e.id!) && claimed.has(e.slug));
    if (displaced.length) {
      await this.store.upsertGames(await this.withSlugs(displaced.map((e) => ({ ...e, slug: undefined })), claimed));
    }
    const written = await this.store.upsertGames(rows);
    if (!insertOnly) await this.store.deleteOrphanExpansions();
    await this.saveCatalogRelations(all, written, insertOnly);
  }

  /**
   * Writes the game.yml `relations` of the catalogue games just written (`games_relations`, source `catalog`). A
   * related game is found by slug, else by BGG id; one not in the table yet is skipped. A full sync replaces every
   * game.yml relation, an `insertOnly` one only those of the games written.
   */
  private async saveCatalogRelations(games: GameVersions[], written: GameRecord[], insertOnly: boolean) {
    const decls = games.flatMap((v) => {
      const row = written.find((w) => w.slug === v[DEFAULT_LOCALE].summary.slug);
      return row ? v[DEFAULT_LOCALE].relations.map((d) => ({ ...d, gameId: row.id!, game: row.slug! })) : [];
    });
    const targets = decls.length
      ? await this.store.findGames({
          slugs: decls.flatMap((d) => (d.slug ? [d.slug] : [])),
          bggIds: decls.flatMap((d) => (d.bggId ? [d.bggId] : [])),
        })
      : [];
    const links = decls.flatMap(({ gameId, game, type, slug, bggId }): RelationLink[] => {
      const target =
        (slug !== undefined && targets.find((t) => t.slug === slug)) ||
        (bggId !== undefined && targets.find((t) => t.bggId === bggId)) ||
        undefined;
      if (!target) {
        this.logger.warn(`games/${game}: related game "${slug ?? bggId}" is not in the database yet, relation skipped`);
        return [];
      }
      return [{ gameId, relatedId: target.id!, type, source: 'catalog' }];
    });
    await this.store.replaceCatalogRelations(uniqueLinks(links), insertOnly ? written.map((w) => w.id!) : undefined);
  }

  /**
   * Writes the expansion rows of the game.yml expansions of the catalogue games (see `catalogExpansionRecord`) and
   * returns them by slug. An expansion reuses the row of its BGG id, else the row holding its slug (unless that row has
   * another BGG id). Games declaring the same slug share its row (the first one's game.yml data wins). Another row
   * holding a wanted slug gives it up: a BGG row gets a new one, a row without BGG id is left unlinked (then deleted).
   */
  private async saveCatalogExpansions(games: GameVersions[]): Promise<Map<string, GameRecord>> {
    const wanted = new Map<string, { versions: GameVersions; bggId?: number }>();
    for (const versions of games) {
      for (const e of versions[DEFAULT_LOCALE].summary.expansions) {
        if (!wanted.has(e.id)) wanted.set(e.id, { versions, bggId: e.bggId });
      }
    }
    if (!wanted.size) return new Map();
    const existing = await this.store.findGames({
      bggIds: [...wanted.values()].flatMap((w) => (w.bggId ? [w.bggId] : [])),
      slugs: [...wanted.keys()],
    });
    const gameSlugs = new Set(games.map((v) => v[DEFAULT_LOCALE].summary.slug));
    // A catalogue game is never an expansion row
    const usable = existing.filter((e) => !e.catalog);
    const taken = new Set<number>();
    const usedBggIds = new Set(existing.filter((e) => e.catalog && e.bggId !== undefined).map((e) => e.bggId!));
    const records: GameRecord[] = [];
    for (const [slug, w] of wanted) {
      if (gameSlugs.has(slug) || existing.some((e) => e.catalog && e.slug === slug)) {
        this.logger.warn(`expansion "${slug}" left out: it is the slug of a game`);
        continue;
      }
      const free = (e: GameRecord) => !taken.has(e.id!);
      const found =
        (w.bggId !== undefined && usable.find((e) => free(e) && e.bggId === w.bggId)) ||
        usable.find(
          (e) => free(e) && e.slug === slug && (w.bggId === undefined || e.bggId === undefined || e.bggId === w.bggId),
        ) ||
        undefined;
      if (found) taken.add(found.id!);
      const record = catalogExpansionRecord(w.versions, slug, found);
      // A BGG id already held by another row (a catalogue game, an earlier expansion) is left out: it is unique
      if (record.bggId !== undefined && record.bggId !== found?.bggId && usedBggIds.has(record.bggId)) delete record.bggId;
      if (record.bggId !== undefined) usedBggIds.add(record.bggId);
      records.push(record);
    }
    // Free the wanted slugs held by the rows not reused before writing (the slug is unique)
    const slugs = new Set(wanted.keys());
    const displaced = usable.filter((e) => !taken.has(e.id!) && e.slug !== undefined && slugs.has(e.slug));
    if (displaced.length) {
      await this.store.upsertGames(await this.withSlugs(displaced.map((e) => ({ ...e, slug: undefined })), slugs));
    }
    const written = await this.store.upsertGames(records);
    return new Map(written.map((r) => [r.slug!, r]));
  }

  async get(username: string, locale: Locale = DEFAULT_LOCALE): Promise<Library> {
    await this.catalogSync;
    const key = normalizeUsername(username);
    const lib = (await this.store.get(key)) ?? emptyLibrary(key);
    const rows = await this.store.findGames({ slugs: lib.manual.games }, true);
    const items = rows.map((r) => toLibraryItem(r, locale));
    const ownedExpansions: Record<string, string[]> = {};
    for (const r of rows) {
      const owned = r.catalog && lib.manual.expansions[r.catalog.slug];
      if (owned?.length) ownedExpansions[r.catalog!.slug] = owned;
    }

    items.sort((a, b) => byRank(a, b) || a.name.localeCompare(b.name, locale));
    return {
      username: lib.username,
      syncedAt: lib.syncedAt?.toISOString(),
      items,
      ownedExpansions,
      favorites: lib.favorites,
    };
  }

  /**
   * Every game the app supports, from the shared `games` table only: a `games/` folder without row is not listed,
   * its files only add the features of a listed game.
   */
  async catalogGames(locale: Locale = DEFAULT_LOCALE): Promise<GameSummary[]> {
    await this.catalogSync;
    const files = this.games.all();
    return (await this.store.listCatalogGames())
      .map((r) => toGameSummary(r, files.get(r.catalog!.slug)?.[locale], locale))
      .sort((a, b) => a.name.localeCompare(b.name, locale));
  }

  /** The page of a supported game (see `toGameDetail`); 404 when the game has no catalogue row */
  async catalogDetail(slug: string, locale: Locale = DEFAULT_LOCALE): Promise<GameDetail> {
    const row = await this.catalogRow(slug);
    const relations = toRelatedGames(await this.store.findRelations(row.id!), locale);
    return toGameDetail(row, this.games.all().get(slug)?.[locale], locale, relations);
  }

  /** The game.yml data of a supported game, from the database only; 404 when it has no catalogue row */
  async catalogGame(slug: string, locale: Locale = DEFAULT_LOCALE): Promise<GameSummary> {
    const row = await this.catalogRow(slug);
    return toGameSummary(row, this.games.all().get(slug)?.[locale], locale);
  }

  private async catalogRow(slug: string): Promise<GameRecord> {
    await this.catalogSync;
    const [row] = await this.store.findGames({ slugs: [slug] });
    if (!row?.catalog) throw new AppException(HttpStatus.NOT_FOUND, 'gameNotFound', { slug });
    return row;
  }

  /** Every BGG game of the shared `games` table the app does not support (imported or synced by any user), best rank first */
  async bggGames(locale: Locale = DEFAULT_LOCALE): Promise<LibraryItem[]> {
    await this.catalogSync;
    const items = (await this.store.listBggGames()).map((r) => toLibraryItem(r, locale));
    return items.sort((a, b) => byRank(a, b) || a.name.localeCompare(b.name, locale));
  }

  /** Rows of the shared `games` table by game id (`LibraryItem.id`), supported by the app or not; unknown ids are skipped */
  async items(ids: string[], locale: Locale = DEFAULT_LOCALE): Promise<LibraryItem[]> {
    if (!ids.length) return [];
    await this.catalogSync;
    return (await this.store.findGames({ slugs: ids }, true)).map((r) => toLibraryItem(r, locale));
  }

  /**
   * A game or an expansion of the shared `games` table by game id or BGG id (supported by the app or not); an
   * expansion comes with its base games
   */
  async item(id: string | number, locale: Locale = DEFAULT_LOCALE): Promise<LibraryItem> {
    await this.catalogSync;
    const [row] = await this.store.findGames(typeof id === 'number' ? { bggIds: [id] } : { slugs: [id] });
    if (!row) throw new AppException(HttpStatus.NOT_FOUND, 'bggItemNotFound', { bggId: id });
    const item = toLibraryItem(row, locale, true);
    const relations = toRelatedGames(await this.store.findRelations(row.id!), locale);
    if (relations.length) item.relations = relations;
    if (row.kind !== 'expansion') {
      // A supported game has its game.yml expansions on its page; another one its `games_relations` expansion links
      if (row.expansions?.length) item.expansions = row.expansions.map((e) => toExpansion(e, locale));
      return item;
    }
    item.baseGames = await this.baseGames(row, locale);
    return item;
  }

  /**
   * Relates the game `gameId` to the game `request.relatedId` (admin form of the game page, source `admin`), replacing
   * any relation between them; returns the new relations of `gameId`. 404 for an unknown game, 400 for the game
   * itself, 409 when the two games are linked as expansion and base game.
   */
  async addRelation(gameId: string, request: GameRelationRequest, locale: Locale = DEFAULT_LOCALE): Promise<RelatedGame[]> {
    await this.catalogSync;
    const [row] = await this.store.findGames({ slugs: [gameId] });
    if (!row) throw new AppException(HttpStatus.NOT_FOUND, 'gameNotFound', { slug: gameId });
    const [other] = await this.store.findGames({ slugs: [request.relatedId] });
    if (!other) throw new AppException(HttpStatus.NOT_FOUND, 'gameNotFound', { slug: request.relatedId });
    if (other.id === row.id) throw new AppException(HttpStatus.BAD_REQUEST, 'relationSelf');
    const [from, to] = request.reverse ? [other, row] : [row, other];
    const linked = await this.store.setRelation({ gameId: from.id!, relatedId: to.id!, type: request.type, source: 'admin' });
    if (!linked) throw new AppException(HttpStatus.CONFLICT, 'relationExpansion');
    return toRelatedGames(await this.store.findRelations(row.id!), locale);
  }

  /** Base games of an expansion row (`games_relations` expansion links to it), sorted by name */
  private async baseGames(row: GameRecord, locale: Locale): Promise<BaseGame[]> {
    const rows = await this.store.findGames({ expansionIds: [row.id!] });
    return rows
      .filter((b) => b.slug && b.kind === 'game')
      .map((b) => ({ id: b.slug!, name: nameIn(b, locale) }))
      .sort((a, b) => a.name.localeCompare(b.name, locale));
  }

  /**
   * Writes a BGG game or expansion into the shared `games` table (inserted, or merged into its row: the game.yml data
   * of a catalogue game wins) and returns it as listed by the app.
   */
  async saveBggItem(item: BggItem, locale: Locale = DEFAULT_LOCALE): Promise<LibraryItem> {
    await this.catalogSync;
    const [existing] = await this.store.findGames({ bggIds: [item.bggId!] });
    const [saved] = await this.store.upsertGames(await this.withSlugs([bggRecord(item, existing)]));
    await this.linkBaseGames([item], [saved]);
    await this.linkImplementations([item], [saved]);
    return toLibraryItem(saved, locale);
  }

  /**
   * Links the synced BGG expansions to their BGG base games already saved (`games_relations` expansion): the relation is only
   * made when an expansion is synced or imported, never from the data of a base game. A catalogue game keeps its
   * game.yml expansions only; a base game not saved yet is skipped.
   */
  private async linkBaseGames(items: BggItem[], saved: GameRecord[]) {
    const synced = items.filter((i) => i.kind === 'expansion' && i.baseGameIds?.length);
    if (!synced.length) return;
    const expansions = new Map(saved.filter((r) => r.kind === 'expansion').map((r) => [r.bggId, r.id!]));
    const bases = await this.store.findGames({ bggIds: [...new Set(synced.flatMap((i) => i.baseGameIds!))] });
    const baseIds = new Map(bases.filter((b) => b.kind === 'game' && !b.catalog).map((b) => [b.bggId, b.id!]));
    const links = synced.flatMap((i) => {
      const expansionId = expansions.get(i.bggId);
      if (expansionId === undefined) return [];
      return i.baseGameIds!.flatMap((bggId) => {
        const gameId = baseIds.get(bggId);
        return gameId === undefined ? [] : [{ gameId, expansionId }];
      });
    });
    await this.store.linkExpansions(links);
  }

  /**
   * Links the synced BGG items to the games they reimplement and to the games reimplementing them, among the rows
   * already saved (`games_relations`, type `reimplementation`, source `bgg`): BGG gives both sides of the link, so
   * whichever game is saved last makes it. A pair already related (by game.yml or BGG) keeps its relation.
   */
  private async linkImplementations(items: BggItem[], saved: GameRecord[]) {
    const synced = items.filter((i) => i.implementations);
    if (!synced.length) return;
    const ids = new Map(saved.map((r) => [r.bggId, r.id!]));
    const wanted = [...new Set(synced.flatMap((i) => [...i.implementations!.reimplements, ...i.implementations!.reimplementedBy]))];
    for (const r of await this.store.findGames({ bggIds: wanted.filter((id) => !ids.has(id)) })) ids.set(r.bggId, r.id!);
    const links = synced.flatMap((i): RelationLink[] => {
      const self = ids.get(i.bggId);
      if (self === undefined) return [];
      const link = (gameId: number | undefined, relatedId: number | undefined): RelationLink[] =>
        gameId === undefined || relatedId === undefined ? [] : [{ gameId, relatedId, type: 'reimplementation', source: 'bgg' }];
      return [
        ...i.implementations!.reimplements.flatMap((bggId) => link(self, ids.get(bggId))),
        ...i.implementations!.reimplementedBy.flatMap((bggId) => link(ids.get(bggId), self)),
      ];
    });
    await this.store.addBggRelations(uniqueLinks(links));
  }

  /**
   * Imports the BGG collection of `bggUsername` into the library of `owner` (a BGG username for anonymous data,
   * `user:<id>` for an account); `bggUsername` defaults to the owner.
   */
  syncBgg(owner: string, locale?: Locale, bggUsername = owner): Promise<Library> {
    const key = normalizeUsername(owner);
    const running = this.syncing.get(key);
    if (running) return running;
    const sync = this.fetchBgg(key, locale, bggUsername).finally(() => this.syncing.delete(key));
    this.syncing.set(key, sync);
    return sync;
  }

  private async fetchBgg(key: string, locale: Locale | undefined, bggUsername: string): Promise<Library> {
    const syncedAt = (await this.store.get(key))?.syncedAt?.getTime();
    const wait = syncedAt === undefined ? 0 : syncedAt + this.syncCooldownMs - Date.now();
    if (wait > 0) throw new AppException(HttpStatus.TOO_MANY_REQUESTS, 'bggSyncTooSoon', { minutes: Math.ceil(wait / 60_000) });
    await this.catalogSync;
    const items = await this.bgg.fetchCollection(bggUsername.trim());
    const existing = await this.store.findGames({ bggIds: items.map((i) => i.bggId!) });
    const byBggId = new Map(existing.map((e) => [e.bggId, e]));
    const saved = await this.store.upsertGames(
      await this.withSlugs(items.map((i) => bggRecord(i, byBggId.get(i.bggId)))),
    );
    await this.linkBaseGames(items, saved);
    await this.linkImplementations(items, saved);
    // The BGG games join the library's single list, like the games added by hand, and the expansions owned on BGG of its
    // catalogue games their owned expansions. Nothing is removed: a game removed on BGG stays until removed in the app.
    const gameIds = [...new Set(saved.filter((r) => r.kind === 'game' && r.slug).map((r) => r.slug!))];
    const expansionIds = new Set(saved.filter((r) => r.kind === 'expansion').map((r) => r.id!));
    const bases = expansionIds.size ? await this.store.findGames({ expansionIds: [...expansionIds] }) : [];
    let added: string[] = [];
    await this.store.updateLists(key, ({ manual, favorites }) => {
      const games = new Set(manual.games);
      added = gameIds.filter((id) => !games.has(id));
      manual.games = [...new Set([...games, ...gameIds])].sort();
      for (const { catalog } of bases) {
        if (!catalog || !manual.games.includes(catalog.slug)) continue;
        const owned = catalog.expansions.filter((e) => expansionIds.has(e.id)).map((e) => e.slug);
        if (owned.length) manual.expansions[catalog.slug] = [...new Set([...(manual.expansions[catalog.slug] ?? []), ...owned])];
      }
      return { manual, favorites };
    });
    await this.store.setSyncedAt(key, new Date());
    // Popularity: the games newly added by the sync (expansions and rows without id are not counted)
    await this.popularity.record('library', added);
    return this.get(key, locale);
  }

  /**
   * Moves the library of `from` into the one of `to` (account claiming anonymous data): union of the games
   * (expansions merged per game) and of the favourites, latest sync date; `from` is then
   * deleted.
   */
  async moveOwner(from: string, to: string): Promise<void> {
    const src = await this.store.get(normalizeUsername(from));
    if (!src) return;
    const key = normalizeUsername(to);
    const dst = (await this.store.get(key)) ?? emptyLibrary(key);
    const dates = [src.syncedAt, dst.syncedAt].filter((d): d is Date => !!d);
    if (dates.length) {
      const latest = new Date(Math.max(...dates.map((d) => d.getTime())));
      await this.store.setSyncedAt(key, latest);
    }
    await this.store.updateLists(key, (lists) => {
      const manual: ManualSelection = {
        games: [...new Set([...lists.manual.games, ...src.manual.games])].sort(),
        expansions: lists.manual.expansions,
      };
      for (const [slug, ids] of Object.entries(src.manual.expansions)) {
        manual.expansions[slug] = [...new Set([...(manual.expansions[slug] ?? []), ...ids])];
      }
      return { manual, favorites: [...new Set([...lists.favorites, ...src.favorites])].sort() };
    });
    await this.store.deleteLibrary(src.username);
  }

  /**
   * Gives an id (`bggSlug`) to the BGG records without one. An id already taken by another row, by an earlier record
   * of the batch or listed in `reserved` gets the BGG id appended (`<name>-<year>-<bggId>`).
   */
  private async withSlugs(records: GameRecord[], reserved: ReadonlySet<string | undefined> = new Set()): Promise<GameRecord[]> {
    const missing = records.filter((r) => !r.slug && r.bggId !== undefined);
    if (!missing.length) return records;
    const wanted = new Map(missing.map((r) => [r, bggSlug(r.name, r.year, r.bggId!)]));
    const taken = await this.store.findGames({ slugs: [...new Set(wanted.values())] });
    const used = new Set([...reserved, ...records.map((r) => r.slug), ...taken.map((t) => t.slug)]);
    return records.map((r) => {
      const slug = wanted.get(r);
      if (!slug) return r;
      const free = used.has(slug) ? `${slug}-${r.bggId}` : slug;
      used.add(free);
      return { ...r, slug: free };
    });
  }

  /** Deletes the library of an owner (account deletion) */
  async deleteOwner(owner: string): Promise<void> {
    await this.store.deleteLibrary(normalizeUsername(owner));
  }

  /**
   * Adds/removes a game (any `games` row of kind `game` with a game id: supported by the app or only known from BGG)
   * to/from the library, and sets the owned expansions picked by hand (supported games only). A game added by a BGG
   * sync is removed the same way (the next sync adds it back while it is in the BGG collection).
   */
  async setManual(
    username: string,
    slug: string,
    owned: boolean,
    expansions?: string[],
    locale?: Locale,
  ): Promise<Library> {
    await this.catalogSync;
    const key = normalizeUsername(username);
    const [row] = await this.store.findGames({ slugs: [slug] });
    if (row?.kind !== 'game') throw new AppException(HttpStatus.NOT_FOUND, 'gameNotFound', { slug });
    const known = new Set(row.catalog?.expansions.map((e) => e.slug));
    const unknown = expansions?.filter((e) => !known.has(e)) ?? [];
    if (unknown.length) throw new AppException(HttpStatus.NOT_FOUND, 'unknownExpansions', { slug, ids: unknown.join(', ') });
    let added = false;
    await this.store.updateLists(key, ({ manual, favorites }) => {
      const set = new Set(manual.games);
      added = owned && !set.has(slug);
      if (owned) set.add(slug);
      else set.delete(slug);
      manual.games = [...set].sort();
      if (expansions) manual.expansions[slug] = expansions;
      if (!owned) delete manual.expansions[slug];
      return { manual, favorites };
    });
    if (added) await this.popularity.record('library', [slug]);
    return this.get(key, locale);
  }

  /** Counts an opening of the page of game `id` in its popularity; 404 unless `id` is a game of the `games` table */
  async recordView(id: string): Promise<void> {
    await this.catalogSync;
    const [row] = await this.store.findGames({ slugs: [id] });
    if (row?.kind !== 'game') throw new AppException(HttpStatus.NOT_FOUND, 'gameNotFound', { slug: id });
    await this.popularity.record('view', [id]);
  }

  /** Marks a game (any `games` row of kind `game` with a game id, owned or not) as a favourite, or unmarks it */
  async setFavorite(username: string, id: string, favorite: boolean, locale?: Locale): Promise<Library> {
    await this.catalogSync;
    const key = normalizeUsername(username);
    const [row] = await this.store.findGames({ slugs: [id] });
    if (!row || row.kind !== 'game') throw new AppException(HttpStatus.NOT_FOUND, 'gameNotFound', { slug: id });
    await this.store.updateLists(key, ({ manual, favorites }) => {
      const set = new Set(favorites);
      if (favorite) set.add(id);
      else set.delete(id);
      return { manual, favorites: [...set].sort() };
    });
    return this.get(key, locale);
  }

}
