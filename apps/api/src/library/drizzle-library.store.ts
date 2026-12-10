import { OnModuleDestroy } from '@nestjs/common';
import type { BggDetails, BggLink, GameRelationType, Locale } from '@meeple-marshal/shared';
import { and, asc, eq, inArray, isNotNull, isNull, max, ne, notExists, notInArray, or, sql, type SQL } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import {
  categories,
  families,
  gamesCategories,
  gamesFamilies,
  gamesRelations,
  gamesMechanics,
  games,
  gamesTags,
  gamesTranslations,
  libraries,
  mechanics,
  tags,
} from './library.schema.js';
import {
  type CatalogData,
  type ExpansionLink,
  expansionRecord,
  type GameQuery,
  type GameRecord,
  type LibraryLists,
  LibraryStore,
  type RelationLink,
  type RelationRecord,
  StoredLibrary,
} from './library.store.js';

const nullable = <T>(v: T | null): T | undefined => v ?? undefined;

type ItemRow = typeof games.$inferSelect;

/** BGG id → name of every link of the games */
const vocabulary = (games: { links: BggLink[] }[]) => new Map(games.flatMap((g) => g.links.map((l) => [l.id, l.name] as const)));
const uniqueIds = (links: BggLink[]) => [...new Set(links.map((l) => l.id))];

/**
 * Columns of a game row (everything but its id). The BGG data goes into its own columns and relations; the columns
 * shared with game.yml (description, age, credits) take the game.yml value on a catalogue row, else BGG's.
 * `alternate_names` is always written with the BGG data (an empty array at least): it tells it was imported.
 */
function toRow(r: GameRecord): Omit<typeof games.$inferInsert, 'id'> {
  const c = r.catalog;
  const b = r.bgg;
  return {
    bggId: r.bggId ?? null,
    kind: r.kind,
    name: r.name,
    year: r.year ?? null,
    minPlayers: r.minPlayers ?? null,
    maxPlayers: r.maxPlayers ?? null,
    playingTime: r.playingTime ?? null,
    minPlayTime: r.minPlayTime ?? null,
    maxPlayTime: r.maxPlayTime ?? null,
    weight: r.weight ?? null,
    bggRank: r.rank ?? null,
    thumbnail: r.thumbnail ?? null,
    image: b?.image ?? null,
    alternateNames: b?.alternateNames ?? null,
    averageRating: b?.averageRating ?? null,
    bayesAverage: b?.bayesAverage ?? null,
    ratingsCount: b?.ratingsCount ?? null,
    averageWeight: b?.averageWeight ?? null,
    slug: r.slug ?? null,
    lang: c?.lang ?? null,
    locales: c?.locales ?? null,
    age: (c ? c.age : b?.minAge) ?? null,
    solo: c?.solo ?? null,
    released: c?.released ?? null,
    description: (c ? c.description : b?.description) ?? null,
    website: c?.website ?? null,
    melodiceUrl: c?.melodiceUrl ?? null,
    designers: (c ? c.designers : b?.designers) ?? null,
    developers: c?.developers ?? null,
    artists: (c ? c.artists : b?.artists) ?? null,
    publishers: (c ? c.publishers : b?.publishers) ?? null,
  };
}

/**
 * The BGG data of a row, absent until it is imported (see `toRow`). On a catalogue row the shared columns hold the
 * game.yml values, so its BGG description, age and credits are left empty.
 */
function toBggDetails(
  r: ItemRow,
  isCatalog: boolean,
  categories: BggLink[],
  families: BggLink[],
): BggDetails | undefined {
  if (!r.alternateNames) return undefined;
  const own = !isCatalog;
  return {
    description: own ? nullable(r.description) : undefined,
    image: nullable(r.image),
    minAge: own ? nullable(r.age) : undefined,
    alternateNames: r.alternateNames,
    designers: (own && r.designers) || [],
    artists: (own && r.artists) || [],
    publishers: (own && r.publishers) || [],
    categories,
    families,
    averageRating: nullable(r.averageRating),
    bayesAverage: nullable(r.bayesAverage),
    ratingsCount: nullable(r.ratingsCount),
    averageWeight: nullable(r.averageWeight),
  };
}

/** Catalogue columns set to null, for a game gone from `games/` */
const NO_CATALOG = {
  slug: null,
  lang: null,
  locales: null,
  age: null,
  solo: null,
  released: null,
  description: null,
  website: null,
  melodiceUrl: null,
  designers: null,
  developers: null,
  artists: null,
  publishers: null,
};

/** Rows grouped by a key, so each game finds its links in O(1) (a `filter` per game is quadratic on the whole table) */
export function groupBy<T, K>(rows: T[], key: (row: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const row of rows) {
    const k = key(row);
    const group = groups.get(k);
    if (group) group.push(row);
    else groups.set(k, [row]);
  }
  return groups;
}

/** `games_relations` links of type `expansion`: `game_id` is the expansion, `related_id` its base game */
const isExpansion = eq(gamesRelations.type, 'expansion');
/** The other links: relations between games (sequel, re-edition, standalone) */
const isRelation = ne(gamesRelations.type, 'expansion');

export class DrizzleLibraryStore extends LibraryStore implements OnModuleDestroy {
  readonly persistent = true;
  private readonly client: postgres.Sql;
  private readonly db;
  /** Cached `listBggGames` / `listCatalogGames`, cleared by every write to the rows or their expansion links */
  private readonly lists = new Map<'bgg' | 'catalog', Promise<GameRecord[]>>();

  constructor(url: string) {
    super();
    this.client = postgres(url, { max: 5 });
    this.db = drizzle(this.client);
  }

  async onModuleDestroy() {
    await this.client.end({ timeout: 5 });
  }

  async get(username: string): Promise<StoredLibrary | undefined> {
    const [lib] = await this.db.select().from(libraries).where(eq(libraries.username, username));
    if (!lib) return undefined;
    return {
      username,
      syncedAt: nullable(lib.syncedAt),
      manual: lib.manual,
      favorites: lib.favorites,
    };
  }

  async setSyncedAt(username: string, syncedAt: Date) {
    await this.db
      .insert(libraries)
      .values({ username, syncedAt })
      .onConflictDoUpdate({ target: libraries.username, set: { syncedAt } });
  }

  async updateLists(username: string, change: (current: LibraryLists) => LibraryLists) {
    await this.db.transaction(async (tx) => {
      await tx.insert(libraries).values({ username }).onConflictDoNothing();
      const [current] = await tx
        .select({ manual: libraries.manual, favorites: libraries.favorites })
        .from(libraries)
        .where(eq(libraries.username, username))
        .for('update');
      const { manual, favorites } = change(current);
      await tx.update(libraries).set({ manual, favorites }).where(eq(libraries.username, username));
    });
  }

  async deleteLibrary(username: string) {
    await this.db.delete(libraries).where(eq(libraries.username, username));
  }

  async findGames(query: GameQuery, light = false): Promise<GameRecord[]> {
    const filters: SQL[] = [];
    if (query.ids?.length) filters.push(inArray(games.id, query.ids));
    if (query.bggIds?.length) filters.push(inArray(games.bggId, query.bggIds));
    if (query.slugs?.length) filters.push(inArray(games.slug, query.slugs));
    if (query.expansionIds?.length) {
      filters.push(
        inArray(
          games.id,
          this.db
            .select({ id: gamesRelations.relatedId })
            .from(gamesRelations)
            .where(and(isExpansion, inArray(gamesRelations.gameId, query.expansionIds))),
        ),
      );
    }
    if (!filters.length) return [];
    const rows = await this.db
      .select()
      .from(games)
      .where(or(...filters));
    return this.hydrate(rows, !light, !light);
  }

  listBggGames(): Promise<GameRecord[]> {
    return this.cached('bgg', () => this.loadBggGames());
  }

  listCatalogGames(): Promise<GameRecord[]> {
    return this.cached('catalog', async () =>
      // `lang` is set on catalogue rows only
      this.hydrate(await this.db.select().from(games).where(isNotNull(games.lang))),
    );
  }

  /**
   * The two whole-table lists (home page) are read once and shared until a write: rebuilding them on every request
   * kept several copies of the table in the heap and crashed the API (BLK-057). Callers must not mutate them.
   */
  private cached(key: 'bgg' | 'catalog', load: () => Promise<GameRecord[]>): Promise<GameRecord[]> {
    let list = this.lists.get(key);
    if (!list) {
      list = load();
      this.lists.set(key, list);
      // A failed read is not kept: the next request tries again
      list.catch(() => {
        if (this.lists.get(key) === list) this.lists.delete(key);
      });
    }
    return list;
  }

  private async loadBggGames(): Promise<GameRecord[]> {
    const rows = await this.db
      .select()
      .from(games)
      .where(and(eq(games.kind, 'game'), isNotNull(games.bggId), isNull(games.lang)));
    return this.hydrate(rows);
  }

  /** Adds the tags, mechanics, BGG categories and families, translations and expansions of the rows */
  /** `withBggLinks` false: no BGG categories and families (`bgg.categories` / `bgg.families` left empty) */
  private async hydrate(rows: ItemRow[], withExpansions = true, withBggLinks = true): Promise<GameRecord[]> {
    if (!rows.length) return [];
    const ids = rows.map((r) => r.id);
    const [tagRows, mechanicRows, categoryRows, familyRows, textRows, linkRows] = await Promise.all([
      this.db.select().from(gamesTags).where(inArray(gamesTags.itemId, ids)),
      this.db
        .select({ itemId: gamesMechanics.itemId, id: mechanics.id, name: mechanics.name })
        .from(gamesMechanics)
        .innerJoin(mechanics, eq(mechanics.id, gamesMechanics.mechanicId))
        .where(inArray(gamesMechanics.itemId, ids)),
      withBggLinks
        ? this.db
            .select({ itemId: gamesCategories.itemId, id: categories.id, name: categories.name })
            .from(gamesCategories)
            .innerJoin(categories, eq(categories.id, gamesCategories.categoryId))
            .where(inArray(gamesCategories.itemId, ids))
        : [],
      withBggLinks
        ? this.db
            .select({ itemId: gamesFamilies.itemId, id: families.id, name: families.name })
            .from(gamesFamilies)
            .innerJoin(families, eq(families.id, gamesFamilies.familyId))
            .where(inArray(gamesFamilies.itemId, ids))
        : [],
      this.db.select().from(gamesTranslations).where(inArray(gamesTranslations.itemId, ids)),
      withExpansions
        ? this.db
            .select({ gameId: gamesRelations.relatedId, expansionId: gamesRelations.gameId })
            .from(gamesRelations)
            .where(and(isExpansion, inArray(gamesRelations.relatedId, ids)))
            .orderBy(asc(gamesRelations.position))
        : [],
    ]);
    // The expansion rows (one level only: an expansion has no expansions)
    const expansionIds = [...new Set(linkRows.map((l) => l.expansionId))];
    const expansions = new Map(
      (expansionIds.length
        ? await this.hydrate(await this.db.select().from(games).where(inArray(games.id, expansionIds)), false)
        : []
      ).map((e) => [e.id!, e]),
    );
    const byItem = <T extends { itemId: number }>(list: T[]) => groupBy(list, (l) => l.itemId);
    const [tagsBy, mechanicsBy, categoriesBy, familiesBy, textsBy] = [
      byItem(tagRows),
      byItem(mechanicRows),
      byItem(categoryRows),
      byItem(familyRows),
      byItem(textRows),
    ];
    const linksBy = groupBy(linkRows, (l) => l.gameId);
    const linksOf = (groups: Map<number, { id: number; name: string }[]>, itemId: number): BggLink[] =>
      (groups.get(itemId) ?? []).map(({ id, name }) => ({ id, name }));
    const expansionsOf = (gameId: number) =>
      (linksBy.get(gameId) ?? [])
        .filter((l) => !!expansions.get(l.expansionId)?.slug)
        .map((l) => expansionRecord(expansions.get(l.expansionId)!));
    return rows.map((r): GameRecord => {
      const texts = textsBy.get(r.id) ?? [];
      // `lang` is set on catalogue rows only (`slug` is also set on BGG rows)
      const catalog: CatalogData | undefined =
        r.slug && r.lang
        ? {
            slug: r.slug,
            lang: r.lang ?? 'en',
            locales: r.locales ?? [r.lang],
            age: nullable(r.age),
            solo: r.solo ?? false,
            released: nullable(r.released),
            description: nullable(r.description),
            website: nullable(r.website),
            melodiceUrl: nullable(r.melodiceUrl),
            designers: r.designers ?? [],
            developers: r.developers ?? [],
            artists: r.artists ?? [],
            publishers: r.publishers ?? [],
            expansions: expansionsOf(r.id),
            texts: Object.fromEntries(
              texts.map((t) => [
                  t.locale,
                  {
                    name: t.name,
                    description: nullable(t.description),
                    website: nullable(t.website),
                    locale: nullable(t.textLocale),
                  },
                ]),
            ),
          }
        : undefined;
      const names = !catalog && texts.length ? Object.fromEntries(texts.map((t) => [t.locale, t.name])) : undefined;
      // Links of a game without catalogue data (a catalogue game has its `catalog.expansions`)
      const ownExpansions = catalog || !withExpansions ? [] : expansionsOf(r.id);
      return {
        id: r.id,
        bggId: nullable(r.bggId),
        slug: nullable(r.slug),
        kind: r.kind,
        name: r.name,
        year: nullable(r.year),
        minPlayers: nullable(r.minPlayers),
        maxPlayers: nullable(r.maxPlayers),
        playingTime: nullable(r.playingTime),
        minPlayTime: nullable(r.minPlayTime),
        maxPlayTime: nullable(r.maxPlayTime),
        weight: nullable(r.weight),
        rank: nullable(r.bggRank),
        thumbnail: nullable(r.thumbnail),
        bgg: toBggDetails(r, !!catalog, linksOf(categoriesBy, r.id), linksOf(familiesBy, r.id)),
        tags: (tagsBy.get(r.id) ?? []).map((t) => t.tagId),
        mechanics: linksOf(mechanicsBy, r.id),
        catalog,
        ...(names && { names }),
        ...(ownExpansions.length > 0 && { expansions: ownExpansions }),
      };
    });
  }

  async upsertGames(records: GameRecord[]): Promise<GameRecord[]> {
    if (!records.length) return [];
    const written = await this.db.transaction(async (tx) => {
      const saved: GameRecord[] = [];
      for (const r of records) {
        const row = toRow(r);
        const [{ id }] = r.id
          ? await tx.update(games).set(row).where(eq(games.id, r.id)).returning({ id: games.id })
          : await tx.insert(games).values(row).returning({ id: games.id });
        saved.push({ ...r, id });
      }
      const ids = saved.map((r) => r.id!);
      await tx.delete(gamesTags).where(inArray(gamesTags.itemId, ids));
      await tx.delete(gamesMechanics).where(inArray(gamesMechanics.itemId, ids));
      await tx.delete(gamesCategories).where(inArray(gamesCategories.itemId, ids));
      await tx.delete(gamesFamilies).where(inArray(gamesFamilies.itemId, ids));
      await tx.delete(gamesTranslations).where(inArray(gamesTranslations.itemId, ids));
      await tx.delete(gamesRelations).where(and(isExpansion, inArray(gamesRelations.relatedId, ids)));

      const tagIds = [...new Set(saved.flatMap((r) => r.tags))];
      if (tagIds.length) await tx.insert(tags).values(tagIds.map((id) => ({ id }))).onConflictDoNothing();
      const itemTags = saved.flatMap((r) => [...new Set(r.tags)].map((tagId) => ({ itemId: r.id!, tagId })));
      if (itemTags.length) await tx.insert(gamesTags).values(itemTags);

      const allMechanics = new Map(saved.flatMap((r) => r.mechanics.map((m) => [m.id, m.name] as const)));
      if (allMechanics.size) {
        for (const [id, name] of allMechanics) {
          await tx.insert(mechanics).values({ id, name }).onConflictDoUpdate({ target: mechanics.id, set: { name } });
        }
      }
      const itemMechanics = saved.flatMap((r) =>
        [...new Set(r.mechanics.map((m) => m.id))].map((mechanicId) => ({ itemId: r.id!, mechanicId })),
      );
      if (itemMechanics.length) await tx.insert(gamesMechanics).values(itemMechanics);

      // BGG categories and families: vocabulary rows (name kept up to date), then the links of each game
      const linksOf = (pick: (b: BggDetails) => BggLink[]) => saved.map((r) => ({ itemId: r.id!, links: r.bgg ? pick(r.bgg) : [] }));
      const categoryLinks = linksOf((b) => b.categories);
      const familyLinks = linksOf((b) => b.families);
      for (const [id, name] of vocabulary(categoryLinks)) {
        await tx.insert(categories).values({ id, name }).onConflictDoUpdate({ target: categories.id, set: { name } });
      }
      for (const [id, name] of vocabulary(familyLinks)) {
        await tx.insert(families).values({ id, name }).onConflictDoUpdate({ target: families.id, set: { name } });
      }
      const itemCategories = categoryLinks.flatMap(({ itemId, links }) =>
        uniqueIds(links).map((categoryId) => ({ itemId, categoryId })),
      );
      if (itemCategories.length) await tx.insert(gamesCategories).values(itemCategories);
      const itemFamilies = familyLinks.flatMap(({ itemId, links }) =>
        uniqueIds(links).map((familyId) => ({ itemId, familyId })),
      );
      if (itemFamilies.length) await tx.insert(gamesFamilies).values(itemFamilies);

      const texts = saved.flatMap((r) => [
        ...Object.entries(r.catalog?.texts ?? {}).map(([locale, t]) => ({
          itemId: r.id!,
          locale: locale as Locale,
          name: t.name,
          description: t.description ?? null,
          website: t.website ?? null,
          textLocale: t.locale ?? null,
        })),
        ...(r.catalog ? [] : Object.entries(r.names ?? {})).map(([locale, name]) => ({
          itemId: r.id!,
          locale: locale as Locale,
          name,
        })),
      ]);
      if (texts.length) await tx.insert(gamesTranslations).values(texts);

      // Expansion links of the base games: game.yml ones on a catalogue game, else the links saved from BGG
      const links = saved.flatMap((r) =>
        (r.catalog?.expansions ?? r.expansions ?? []).map((e, position) => ({
          gameId: e.id,
          relatedId: r.id!,
          type: 'expansion' as const,
          source: r.catalog ? ('catalog' as const) : ('bgg' as const),
          position,
        })),
      );
      // A pair already linked another way (a game.yml relation) keeps that link
      if (links.length) await tx.insert(gamesRelations).values(links).onConflictDoNothing();
      return saved;
    });
    this.lists.clear();
    return written;
  }

  async linkExpansions(links: ExpansionLink[]) {
    if (!links.length) return;
    await this.db.transaction(async (tx) => {
      const gameIds = [...new Set(links.map((l) => l.gameId))];
      const last = new Map(
        (
          await tx
            .select({ gameId: gamesRelations.relatedId, position: max(gamesRelations.position) })
            .from(gamesRelations)
            .where(and(isExpansion, inArray(gamesRelations.relatedId, gameIds)))
            .groupBy(gamesRelations.relatedId)
        ).map((r) => [r.gameId, r.position ?? -1]),
      );
      const values = links.map(({ gameId, expansionId }) => {
        const position = (last.get(gameId) ?? -1) + 1;
        last.set(gameId, position);
        return { gameId: expansionId, relatedId: gameId, type: 'expansion' as const, source: 'bgg' as const, position };
      });
      await tx.insert(gamesRelations).values(values).onConflictDoNothing();
    });
    this.lists.clear();
  }

  async findRelations(id: number): Promise<RelationRecord[]> {
    const links = await this.db
      .select()
      .from(gamesRelations)
      .where(and(isRelation, or(eq(gamesRelations.gameId, id), eq(gamesRelations.relatedId, id))));
    if (!links.length) return [];
    const otherIds = [...new Set(links.map((l) => (l.gameId === id ? l.relatedId : l.gameId)))];
    const others = new Map(
      (await this.hydrate(await this.db.select().from(games).where(inArray(games.id, otherIds)), false)).map((g) => [g.id!, g]),
    );
    return links.flatMap((l): RelationRecord[] => {
      const reverse = l.gameId !== id;
      const other = others.get(reverse ? l.gameId : l.relatedId);
      // `isRelation` leaves the expansion links out
      return other ? [{ type: l.type as GameRelationType, reverse, other }] : [];
    });
  }

  async replaceCatalogRelations(links: RelationLink[], gameIds?: number[]) {
    await this.db.transaction(async (tx) => {
      if (!gameIds || gameIds.length) {
        const scope = gameIds ? inArray(gamesRelations.gameId, gameIds) : undefined;
        await tx.delete(gamesRelations).where(and(isRelation, eq(gamesRelations.source, 'catalog'), scope));
      }
      if (!links.length) return;
      // A pair related by an admin (whichever way) keeps that relation
      const ids = [...new Set(links.flatMap((l) => [l.gameId, l.relatedId]))];
      const admin = new Set(
        (
          await tx
            .select({ gameId: gamesRelations.gameId, relatedId: gamesRelations.relatedId })
            .from(gamesRelations)
            .where(and(eq(gamesRelations.source, 'admin'), inArray(gamesRelations.gameId, ids), inArray(gamesRelations.relatedId, ids)))
        ).flatMap((l) => [`${l.gameId}:${l.relatedId}`, `${l.relatedId}:${l.gameId}`]),
      );
      const kept = links.filter((l) => !admin.has(`${l.gameId}:${l.relatedId}`));
      if (!kept.length) return;
      await tx
        .insert(gamesRelations)
        .values(kept)
        .onConflictDoUpdate({
          target: [gamesRelations.gameId, gamesRelations.relatedId],
          set: { type: sql`excluded.type`, source: sql`excluded.source` },
          // An expansion link is never turned into a relation, an admin relation never replaced
          setWhere: and(isRelation, ne(gamesRelations.source, 'admin')),
        });
    });
  }

  async addBggRelations(links: RelationLink[]) {
    if (!links.length) return;
    await this.db.insert(gamesRelations).values(links).onConflictDoNothing();
  }

  async setRelation(link: RelationLink) {
    const { gameId, relatedId } = link;
    const pair = or(
      and(eq(gamesRelations.gameId, gameId), eq(gamesRelations.relatedId, relatedId)),
      and(eq(gamesRelations.gameId, relatedId), eq(gamesRelations.relatedId, gameId)),
    );
    return this.db.transaction(async (tx) => {
      const rows = await tx.select({ id: games.id }).from(games).where(inArray(games.id, [gameId, relatedId]));
      if (rows.length !== 2) return false;
      const [expansion] = await tx.select().from(gamesRelations).where(and(isExpansion, pair));
      if (expansion) return false;
      await tx.delete(gamesRelations).where(and(isRelation, pair));
      await tx.insert(gamesRelations).values(link);
      return true;
    });
  }

  async detachCatalog(keep: number[]) {
    const notKept = keep.length ? notInArray(games.id, keep) : undefined;
    await this.db.transaction(async (tx) => {
      await tx.delete(games).where(and(isNull(games.bggId), isNotNull(games.lang), notKept));
      // The id (slug) goes with the catalogue data: another row may take it over
      const detached = await tx
        .update(games)
        .set(NO_CATALOG)
        .where(and(isNotNull(games.lang), notKept))
        .returning({ id: games.id });
      if (detached.length) {
        const ids = detached.map((d) => d.id);
        await tx.delete(gamesTranslations).where(inArray(gamesTranslations.itemId, ids));
        await tx.delete(gamesRelations).where(and(isExpansion, inArray(gamesRelations.relatedId, ids)));
      }
    });
    this.lists.clear();
  }

  async deleteOrphanExpansions() {
    await this.db
      .delete(games)
      .where(
        and(
          eq(games.kind, 'expansion'),
          isNull(games.bggId),
          isNull(games.lang),
          notExists(this.db.select().from(gamesRelations).where(and(isExpansion, eq(gamesRelations.gameId, games.id)))),
        ),
      );
    this.lists.clear();
  }
}
