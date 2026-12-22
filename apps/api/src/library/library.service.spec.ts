import { resolve } from 'node:path';
import { type BggDetails, LOCALES, type LibraryItem } from '@meeple-marshal/shared';
import { type GameVersions, GamesService } from '../games/games.service.js';
import type { BggClient, BggItem } from './bgg.client.js';
import {
  assertExpansions,
  bggRecord,
  bggSlug,
  catalogExpansionRecord,
  catalogRecord,
  LibraryService,
} from './library.service.js';
import { MemoryPopularityStore } from '../popularity/popularity.store.js';
import { PopularityService } from '../popularity/popularity.service.js';
import { expansionRecord, MemoryLibraryStore } from './library.store.js';

const FIXTURES = resolve(import.meta.dirname, '../../test/fixtures/games');
const slug = 'mist-merchants-2020';
/** Slug of the fixture game's expansion (game.yml `expansions`) */
const exp = 'mist-lighthouses-2021';

/** The fixture game, with a BGG id when given */
function fixture(bggId?: number): GameVersions {
  const games = new GamesService(FIXTURES);
  games.reload();
  const versions = structuredClone(games.all().get(slug)!);
  if (bggId) for (const l of LOCALES) versions[l].summary.bggId = bggId;
  return versions;
}

const details: BggDetails = {
  description: 'Merchants trade in the mist.',
  minAge: 12,
  alternateNames: ['Les Marchands de Brume'],
  designers: ['Ann Example'],
  artists: ['Bob Painter'],
  publishers: ['Example Games'],
  categories: [{ id: 1021, name: 'Economic' }],
  families: [],
  averageRating: 7.4,
  ratingsCount: 1200,
};

const bggGame = (o: Partial<LibraryItem> = {}): LibraryItem => ({
  bggId: 42,
  kind: 'game',
  name: 'Mist Merchants',
  year: 2019,
  minPlayers: 2,
  maxPlayers: 5,
  playingTime: 90,
  weight: 'hard',
  tags: ['economic'],
  mechanics: [{ id: 2004, name: 'Set Collection' }],
  thumbnail: 'https://example.org/mist.jpg',
  ...o,
});

describe('catalogRecord', () => {
  it('copies the game.yml data, its credits and the name/description of every locale', () => {
    const r = catalogRecord(fixture());
    expect(r).toMatchObject({
      kind: 'game',
      name: 'Les Marchands de Brume',
      year: 2020,
      minPlayers: 1,
      maxPlayers: 4,
      minPlayTime: 30,
      maxPlayTime: 45,
      playingTime: 45,
      tags: ['strategy'],
      mechanics: [],
      catalog: {
        slug,
        lang: 'fr',
        age: 10,
        solo: true,
        released: '2020',
        designers: ['Ann Example'],
        publishers: ['Example Games'],
        // Linked to the saved expansion rows only
        expansions: [],
      },
    });
    expect(r.bggId).toBeUndefined();
    expect(r.catalog!.texts.de?.name).toBe('Die Nebelhändler');
    expect(Object.keys(r.catalog!.texts).sort()).toEqual([...LOCALES].sort());
  });

  it('keeps the BGG-only data of the row, game.yml wins for the rest', () => {
    const existing = { ...bggRecord(bggGame()), id: 7 };
    const r = catalogRecord(fixture(42), existing);
    expect(r).toMatchObject({
      id: 7,
      bggId: 42,
      name: 'Les Marchands de Brume',
      maxPlayers: 4,
      tags: ['strategy'],
      mechanics: [{ id: 2004, name: 'Set Collection' }],
      thumbnail: 'https://example.org/mist.jpg',
      // No complexity in the fixture game.yml: the BGG one is kept
      weight: 'hard',
    });
  });

  it('links the given expansion rows by slug', () => {
    const row = { id: 9, kind: 'expansion' as const, slug: exp, name: 'Les Phares', tags: [], mechanics: [], names: { de: 'Die Leuchttürme' } };
    const r = catalogRecord(fixture(), undefined, new Map([[exp, row]]));
    expect(r.catalog!.expansions).toEqual([
      expect.objectContaining({ slug: exp, id: 9, name: 'Les Phares', names: { de: 'Die Leuchttürme' } }),
    ]);
  });
});

describe('catalogExpansionRecord', () => {
  it('builds an expansion row with its game.yml name in every locale', () => {
    const r = catalogExpansionRecord(fixture(), exp);
    expect(r).toMatchObject({ kind: 'expansion', name: 'Les Phares', slug: exp });
    expect(r.bggId).toBeUndefined();
    expect(r.names).toMatchObject({ fr: 'Les Phares', de: 'Die Leuchttürme' });
    expect(Object.keys(r.names!).sort()).toEqual([...LOCALES].sort());
  });

  it('keeps the BGG data of an existing row, its slug replaced by the game.yml one', () => {
    const existing = { ...bggRecord({ bggId: 43, kind: 'expansion', name: 'Mist: Lighthouses', thumbnail: 't.jpg' }), id: 5, slug: 'x' };
    expect(catalogExpansionRecord(fixture(), exp, existing)).toMatchObject({
      id: 5,
      bggId: 43,
      slug: exp,
      name: 'Mist: Lighthouses',
      thumbnail: 't.jpg',
      names: { de: 'Die Leuchttürme' },
    });
  });
});

describe('bggRecord', () => {
  it('builds a row from a BGG item', () => {
    expect(bggRecord(bggGame())).toMatchObject({ bggId: 42, name: 'Mist Merchants', weight: 'hard', tags: ['economic'] });
  });

  it('updates the BGG rank, catalogue game or not', () => {
    expect(bggRecord(bggGame({ rank: 12 })).rank).toBe(12);
    const catalog = { ...catalogRecord(fixture(42)), id: 3, rank: 50 };
    expect(bggRecord(bggGame({ rank: 12 }), catalog).rank).toBe(12);
    // game.yml has no rank: the copy of the catalogue keeps the BGG one
    expect(catalogRecord(fixture(42), catalog).rank).toBe(50);
  });

  it('only updates the thumbnail and mechanics of a catalogue game', () => {
    const catalog = { ...catalogRecord(fixture(42)), id: 3 };
    const r = bggRecord(bggGame({ thumbnail: 'https://example.org/new.jpg' }), catalog);
    expect(r).toMatchObject({
      id: 3,
      name: 'Les Marchands de Brume',
      maxPlayers: 4,
      tags: ['strategy'],
      thumbnail: 'https://example.org/new.jpg',
      mechanics: [{ id: 2004, name: 'Set Collection' }],
      catalog: { slug },
    });
  });

  it('saves the full BGG data, catalogue game or not, and keeps it when BGG returned none', () => {
    expect(bggRecord(bggGame({ bgg: details })).bgg).toEqual(details);
    const catalog = { ...catalogRecord(fixture(42)), id: 3 };
    const saved = bggRecord(bggGame({ bgg: details }), catalog);
    // Kept apart: the game.yml description and credits stay the catalogue ones
    expect(saved).toMatchObject({ bgg: details, catalog: { designers: ['Ann Example'] } });
    expect(bggRecord(bggGame(), saved).bgg).toEqual(details);
    expect(bggRecord(bggGame(), { ...bggRecord(bggGame({ bgg: details })), id: 4 }).bgg).toEqual(details);
    // A new copy of the catalogue keeps it too
    expect(catalogRecord(fixture(42), saved).bgg).toEqual(details);
  });
});

describe('bggSlug', () => {
  it('joins the BGG name in kebab-case and the year', () => {
    expect(bggSlug('Brass: Birmingham', 2018, 224517)).toBe('brass-birmingham-2018');
    expect(bggSlug('Café  Crème & Co.', 2021, 1)).toBe('cafe-creme-co-2021');
  });

  it('falls back on the BGG id without year or latin name', () => {
    expect(bggSlug('Old Game', undefined, 12)).toBe('old-game-12');
    expect(bggSlug('Old Game', 0, 12)).toBe('old-game-12');
    expect(bggSlug('将棋', 1900, 2065)).toBe('bgg-2065-1900');
  });
});

describe('LibraryService', () => {
  function setup(collection: LibraryItem[] = []) {
    const games = new GamesService(FIXTURES);
    games.reload();
    const store = new MemoryLibraryStore();
    const bgg = { fetchCollection: async () => collection } as unknown as BggClient;
    const popularity = new PopularityService(new MemoryPopularityStore());
    const service = new LibraryService(store, bgg, games, popularity);
    service.syncCooldownMs = 0;
    return { games, store, service, popularity };
  }

  it('copies the games/ catalogue into the store', async () => {
    const { games, store, service } = setup();
    await service.syncCatalog(games.all());
    const [row] = await store.findGames({ slugs: [slug] });
    expect(row).toMatchObject({ kind: 'game', name: 'Les Marchands de Brume', catalog: { slug } });
    // A new copy updates the same row
    await service.syncCatalog(games.all());
    expect(await store.findGames({ slugs: [slug] })).toHaveLength(1);
  });

  it('links the game.yml expansions to expansion rows, reused by the next copies', async () => {
    const { games, store, service } = setup();
    await service.syncCatalog(games.all());
    const [row] = await store.findGames({ slugs: [slug] });
    const [link] = row.catalog!.expansions;
    expect(link).toMatchObject({ name: 'Les Phares', slug: exp });
    const [expansion] = await store.findGames({ ids: [link.id] });
    expect(expansion).toMatchObject({ kind: 'expansion', names: { de: 'Die Leuchttürme' } });
    expect(expansion.catalog).toBeUndefined();
    // Not listed as a game
    expect((await service.catalogGames('en')).map((g) => g.slug)).toEqual([slug]);
    expect(await service.bggGames()).toEqual([]);
    expect((await service.catalogDetail(slug, 'de')).expansions).toEqual([
      expect.objectContaining({ id: exp, name: 'Die Leuchttürme' }),
    ]);

    await service.syncCatalog(games.all());
    const [again] = await store.findGames({ slugs: [slug] });
    expect(again.catalog!.expansions.map((e) => e.id)).toEqual([link.id]);

    // An expansion gone from game.yml loses its row
    const versions = structuredClone(games.all().get(slug)!);
    for (const l of LOCALES) versions[l].summary.expansions = [];
    await service.syncCatalog(new Map([[slug, versions]]));
    expect(await store.findGames({ ids: [link.id] })).toEqual([]);
    const [without] = await store.findGames({ slugs: [slug] });
    expect(without.catalog!.expansions).toEqual([]);
  });

  it('reuses the expansion row holding its slug (left unlinked by an interrupted seed)', async () => {
    const { games, store, service } = setup();
    const [orphan] = await store.upsertGames([{ kind: 'expansion', name: 'Les Phares', slug: exp, tags: [], mechanics: [] }]);
    await service.syncCatalog(games.all());
    expect(await store.findGames({ slugs: [exp] })).toEqual([expect.objectContaining({ id: orphan.id })]);
    const [row] = await store.findGames({ slugs: [slug] });
    expect(row.catalog!.expansions).toEqual([expect.objectContaining({ slug: exp, id: orphan.id })]);
  });

  it('frees the slug of an expansion held by a BGG row with another BGG id', async () => {
    const { games, store, service } = setup();
    const [other] = await store.upsertGames([
      { bggId: 99, kind: 'expansion', name: 'Mist Lighthouses', year: 2021, slug: exp, tags: [], mechanics: [] },
    ]);
    const versions = structuredClone(games.all().get(slug)!);
    for (const l of LOCALES) versions[l].summary.expansions[0].bggId = 43;
    await service.syncCatalog(new Map([[slug, versions]]));
    const [row] = await store.findGames({ slugs: [slug] });
    const [link] = row.catalog!.expansions;
    expect(link).toMatchObject({ slug: exp, bggId: 43 });
    expect(link.id).not.toBe(other.id);
    expect((await store.findGames({ ids: [other.id!] }))[0].slug).toBe(`${exp}-99`);
  });

  it('links an expansion with a BGG id to the row of the BGG sync, owned with it', async () => {
    const expansion: LibraryItem = {
      bggId: 43,
      kind: 'expansion',
      name: 'Mist: Lighthouses',
      year: 2021,
      thumbnail: 'https://example.org/lighthouses.jpg',
    };
    const { games, store, service } = setup([expansion]);
    await service.syncBgg('kevin');
    const [synced] = await store.findGames({ bggIds: [43] });
    const versions = structuredClone(games.all().get(slug)!);
    for (const l of LOCALES) versions[l].summary.expansions[0].bggId = 43;
    await service.syncCatalog(new Map([[slug, versions]]));

    const [row] = await store.findGames({ slugs: [slug] });
    expect(row.catalog!.expansions).toEqual([expect.objectContaining({ slug: exp, id: synced.id, bggId: 43 })]);
    // Owned on BGG: owned with the game, from the next sync once the game is in the library
    await service.setManual('kevin', slug, true);
    expect((await service.get('kevin')).ownedExpansions).toEqual({});
    expect((await service.syncBgg('kevin')).ownedExpansions).toEqual({ [slug]: [exp] });
    expect((await service.catalogDetail(slug, 'de')).expansions).toEqual([
      {
        id: exp,
        name: 'Die Leuchttürme',
        bggId: 43,
        gameId: 'mist-lighthouses-2021',
        year: 2021,
        thumbnail: 'https://example.org/lighthouses.jpg',
        players: { min: 1, max: 5 },
      },
    ]);
    // The page of the expansion links to its base game, named in the requested language
    expect((await service.item(43, 'de')).baseGames).toEqual([{ id: slug, name: 'Die Nebelhändler' }]);
    expect((await service.item('mist-lighthouses-2021', 'fr')).baseGames).toEqual([{ id: slug, name: 'Les Marchands de Brume' }]);
    // A game has no base games
    expect((await service.item(slug)).baseGames).toBeUndefined();
    // A new BGG sync keeps the translated names
    await service.syncBgg('kevin');
    const [resynced] = await store.findGames({ bggIds: [43] });
    expect(resynced.names?.de).toBe('Die Leuchttürme');
  });

  it('lists the manual games from the database only, translated', async () => {
    const { games, service } = setup();
    await service.syncCatalog(games.all());
    await service.setManual('Kevin', slug, true, [exp]);
    // The listing no longer reads games/: an empty catalogue in memory changes nothing
    games.all = () => new Map();
    const lib = await service.get('kevin', 'de');
    expect(lib.items).toEqual([
      expect.objectContaining({ name: 'Die Nebelhändler', slug, tags: ['strategy'], age: 10 }),
    ]);
    expect(lib.ownedExpansions).toEqual({ [slug]: [exp] });
  });

  it('lists the BGG games the app does not support, best rank first', async () => {
    const { games, store, service } = setup();
    await service.syncCatalog(games.all());
    await store.upsertGames([
      bggRecord(bggGame({ bggId: 1, name: 'Unranked' })),
      bggRecord(bggGame({ bggId: 2, name: 'Top', rank: 3 })),
      bggRecord({ bggId: 3, kind: 'expansion', name: 'An expansion' }),
    ]);
    const list = await service.bggGames();
    // The catalogue game and the expansion are left out
    expect(list.map((i) => [i.name, i.slug])).toEqual([
      ['Top', undefined],
      ['Unranked', undefined],
    ]);
  });

  it('refuses a BGG sync of the same library during the cooldown, and joins a running one', async () => {
    const { store } = setup();
    let calls = 0;
    const bgg = { fetchCollection: async () => (calls++, []) } as unknown as BggClient;
    const games = new GamesService(FIXTURES);
    const service = new LibraryService(store, bgg, games, new PopularityService(new MemoryPopularityStore()));
    const [a, b] = await Promise.all([service.syncBgg('kevin'), service.syncBgg('Kevin')]);
    expect(a).toBe(b);
    expect(calls).toBe(1);
    await expect(service.syncBgg('kevin')).rejects.toMatchObject({ key: 'bggSyncTooSoon', params: { minutes: 5 } });
    await service.syncBgg('other');
    expect(calls).toBe(2);
  });

  it('stores a BGG collection as shared rows, its games added to the library', async () => {
    const expansion: LibraryItem = { bggId: 43, kind: 'expansion', name: 'Mist: Lighthouses' };
    const { games, store, service } = setup([bggGame({ bggId: 100, name: 'Other' }), expansion]);
    await service.syncCatalog(games.all());
    const lib = await service.syncBgg('Kevin', 'en');
    expect(lib.syncedAt).toBeDefined();
    // The library lists games only: an expansion counts as an owned expansion of its catalogue game
    expect(lib.items.map((i) => [i.name, i.kind, i.weight])).toEqual([['Other', 'game', 'hard']]);
    // One shared row per BGG id, the catalogue game row included
    expect(await store.findGames({ bggIds: [100, 43] })).toHaveLength(2);
  });

  it('lists the games by BGG rank, unranked ones last by name', async () => {
    const { games, service } = setup([
      bggGame({ bggId: 100, name: 'Zebra', rank: 3 }),
      bggGame({ bggId: 101, name: 'Beta' }),
      bggGame({ bggId: 102, name: 'Alpha' }),
      bggGame({ bggId: 103, name: 'Yak', rank: 1 }),
    ]);
    await service.syncCatalog(games.all());
    const lib = await service.syncBgg('Kevin', 'en');
    expect(lib.items.map((i) => [i.name, i.rank])).toEqual([
      ['Yak', 1],
      ['Zebra', 3],
      ['Alpha', undefined],
      ['Beta', undefined],
    ]);
  });

  it('links a BGG game to its catalogue row, game.yml data first', async () => {
    const { store, service } = setup([bggGame()]);
    await service.syncCatalog(new Map([[slug, fixture(42)]]));
    const lib = await service.syncBgg('kevin', 'en');
    expect(lib.items).toEqual([
      expect.objectContaining({
        bggId: 42,
        slug,
        name: 'The Mist Merchants',
        maxPlayers: 4,
        thumbnail: 'https://example.org/mist.jpg',
      }),
    ]);
    expect(await store.findGames({ bggIds: [42] })).toHaveLength(1);
  });

  it('detaches the catalogue data of a game removed from games/', async () => {
    const { games, store, service } = setup();
    await service.syncCatalog(games.all());
    await service.syncCatalog(new Map());
    // Without BGG id, the row only held catalogue data: it is gone
    expect(await store.findGames({ slugs: [slug] })).toEqual([]);
  });

  it('returns a BGG game by id, even when the app does not support it', async () => {
    const { games, service } = setup([bggGame({ bggId: 100, name: 'Other' })]);
    await service.syncCatalog(games.all());
    await service.syncBgg('kevin', 'en');
    expect(await service.item(100, 'en')).toMatchObject({ bggId: 100, name: 'Other', weight: 'hard' });
    expect((await service.item(100, 'en')).slug).toBeUndefined();
  });

  it('lists the expansion links of a game the app does not support, kept by the next BGG syncs', async () => {
    const { games, store, service } = setup([
      bggGame({ bggId: 100, name: 'Other', bgg: details }),
      bggGame({ bggId: 101, kind: 'expansion', name: 'Other: Harbour', year: 2022, thumbnail: 'https://example.org/exp.jpg' }),
    ]);
    await service.syncCatalog(games.all());
    await service.syncBgg('kevin', 'en');
    // No link: no expansions
    expect((await service.item(100, 'en')).expansions).toBeUndefined();
    const [base] = await store.findGames({ bggIds: [100] });
    const [expansion] = await store.findGames({ bggIds: [101] });
    await store.upsertGames([{ ...base, expansions: [expansionRecord(expansion)] }]);

    const page = {
      id: expansion.slug,
      gameId: expansion.slug,
      name: 'Other: Harbour',
      bggId: 101,
      year: 2022,
      thumbnail: 'https://example.org/exp.jpg',
    };
    expect((await service.item(100, 'en')).expansions).toEqual([page]);
    expect((await service.item(101, 'en')).baseGames).toEqual([{ id: base.slug, name: 'Other' }]);
    // A new BGG sync keeps the link; listings and expansions have no expansions
    await service.syncBgg('kevin', 'en');
    expect((await service.item(100, 'en')).expansions).toEqual([page]);
    expect((await service.bggGames('en'))[0]).not.toHaveProperty('expansions');
    expect((await service.item(101, 'en')).expansions).toBeUndefined();
  });

  it('links a synced expansion to its BGG base games already saved, not to a catalogue game', async () => {
    const { store, service } = setup([
      bggGame({ bggId: 100, name: 'Other', bgg: details }),
      bggGame({ bggId: 101, kind: 'expansion', name: 'Other: Harbour', baseGameIds: [100, 42, 999] } as BggItem),
    ]);
    await service.syncCatalog(new Map([[slug, fixture(42)]]));
    await service.syncBgg('kevin', 'en');
    const harbour = await service.item(101, 'en');
    expect((await service.item(100, 'en')).expansions).toMatchObject([{ id: harbour.id, gameId: harbour.id, bggId: 101 }]);
    // The base game saved in the same sync is linked; the catalogue game keeps its game.yml expansions only
    expect(harbour.baseGames).toEqual([{ id: (await service.item(100, 'en')).id, name: 'Other' }]);
    const [catalogGame] = await store.findGames({ bggIds: [42] });
    expect(catalogGame.catalog!.expansions.map((e) => e.slug)).toEqual([exp]);
    // A new sync keeps a single link
    await service.syncBgg('kevin', 'en');
    expect((await service.item(100, 'en')).expansions).toHaveLength(1);
  });

  it('only links an expansion when the expansion is synced, not when its base game is', async () => {
    const { games, service } = setup();
    await service.syncCatalog(games.all());
    const expansion: BggItem = bggGame({ bggId: 201, kind: 'expansion', name: 'Ext', baseGameIds: [200] });
    await service.saveBggItem(expansion);
    const base = await service.saveBggItem(bggGame({ bggId: 200, name: 'Late Base' }));
    expect((await service.item(201, 'en')).baseGames).toEqual([]);
    expect((await service.item(200, 'en')).expansions).toBeUndefined();
    // The next sync of the expansion makes the link, kept by later syncs of the base game
    await service.saveBggItem(expansion);
    await service.saveBggItem(bggGame({ bggId: 200, name: 'Late Base' }));
    expect((await service.item(201, 'en')).baseGames).toEqual([{ id: base.id, name: 'Late Base' }]);
    expect((await service.item(200, 'en')).expansions).toMatchObject([{ bggId: 201 }]);
  });

  it('writes the game.yml relations to the saved games and shows them both ways', async () => {
    const { store, service } = setup([bggGame({ bggId: 100, name: 'Other', year: 2015 })]);
    await service.syncBgg('kevin', 'en');
    const other = await service.item(100, 'en');
    const versions = fixture();
    for (const l of LOCALES) {
      versions[l].relations = [
        { type: 'sequel', bggId: 100 },
        // Not in the database: skipped
        { type: 'standalone', slug: 'unknown-game-2000' },
      ];
    }
    await service.syncCatalog(new Map([[slug, versions]]));
    const detail = await service.catalogDetail(slug, 'en');
    expect(detail.relations).toEqual([
      { type: 'sequel', reverse: false, id: other.id, name: 'Other', year: 2015, thumbnail: 'https://example.org/mist.jpg' },
    ]);
    expect((await service.item(100, 'en')).relations).toEqual([
      expect.objectContaining({ type: 'sequel', reverse: true, id: slug, name: detail.name }),
    ]);
    // A game.yml relation removed from the files is removed by the next seed
    for (const l of LOCALES) versions[l].relations = [];
    await service.syncCatalog(new Map([[slug, versions]]));
    expect((await service.catalogDetail(slug, 'en')).relations).toEqual([]);
    expect((await service.item(100, 'en')).relations).toBeUndefined();
    const [otherRow] = await store.findGames({ bggIds: [100] });
    expect(await store.findRelations(otherRow.id!)).toEqual([]);
  });

  it('links BGG re-editions whichever side is saved last, without replacing a game.yml relation', async () => {
    const { service } = setup();
    const lancashire: BggItem = bggGame({ bggId: 300, name: 'Lancashire', implementations: { reimplements: [], reimplementedBy: [301, 999] } } as Partial<BggItem>);
    const birmingham: BggItem = bggGame({ bggId: 301, name: 'Birmingham', implementations: { reimplements: [300], reimplementedBy: [] } } as Partial<BggItem>);
    // Saved alone, its original is unknown: nothing linked
    await service.saveBggItem(birmingham);
    expect((await service.item(301, 'en')).relations).toBeUndefined();
    // The original saved later makes the link from its own BGG data
    await service.saveBggItem(lancashire);
    await service.saveBggItem(birmingham);
    const original = await service.item(300, 'en');
    expect((await service.item(301, 'en')).relations).toEqual([
      expect.objectContaining({ type: 'reimplementation', reverse: false, id: original.id }),
    ]);
    expect(original.relations).toEqual([expect.objectContaining({ type: 'reimplementation', reverse: true, name: 'Birmingham' })]);

    // A game.yml relation of the same pair wins, and a later BGG sync keeps it
    const versions = fixture(301);
    for (const l of LOCALES) versions[l].relations = [{ type: 'sequel', bggId: 300 }];
    await service.syncCatalog(new Map([[slug, versions]]));
    await service.saveBggItem(birmingham);
    expect((await service.catalogDetail(slug, 'en')).relations).toEqual([
      expect.objectContaining({ type: 'sequel', reverse: false, id: original.id }),
    ]);
  });

  it('sets admin relations both ways, replacing the existing one, and keeps them over game.yml relations', async () => {
    const { store, service } = setup([bggGame({ bggId: 100, name: 'Other', year: 2015 })]);
    await service.syncBgg('kevin', 'en');
    const other = await service.item(100, 'en');
    const versions = fixture();
    for (const l of LOCALES) versions[l].relations = [{ type: 'sequel', bggId: 100 }];
    await service.syncCatalog(new Map([[slug, versions]]));

    // The other game is a re-edition of the catalogue game: replaces the game.yml link of the pair
    expect(await service.addRelation(other.id!, { relatedId: slug, type: 'reimplementation', reverse: false }, 'en')).toEqual([
      expect.objectContaining({ type: 'reimplementation', reverse: false, id: slug }),
    ]);
    expect((await service.catalogDetail(slug, 'en')).relations).toEqual([
      expect.objectContaining({ type: 'reimplementation', reverse: true, id: other.id }),
    ]);
    // A later seed keeps it
    await service.syncCatalog(new Map([[slug, versions]]));
    expect((await service.catalogDetail(slug, 'en')).relations).toEqual([
      expect.objectContaining({ type: 'reimplementation', reverse: true, id: other.id }),
    ]);
    // Set again from the other side, reversed: still one link for the pair
    expect(await service.addRelation(slug, { relatedId: other.id!, type: 'standalone', reverse: true }, 'en')).toEqual([
      expect.objectContaining({ type: 'standalone', reverse: true, id: other.id }),
    ]);
    const [row] = await store.findGames({ bggIds: [100] });
    expect(await store.findRelations(row.id!)).toHaveLength(1);
  });

  it('refuses an admin relation to an unknown game, to itself, or between an expansion and its base game', async () => {
    const { service } = setup([bggGame({ bggId: 100, name: 'Other' })]);
    await service.syncBgg('kevin', 'en');
    const other = await service.item(100, 'en');
    const expansion = await service.saveBggItem(
      bggGame({ bggId: 101, kind: 'expansion', name: 'Other: Harbour', baseGameIds: [100] } as Partial<BggItem>),
    );
    const request = { type: 'sequel', reverse: false } as const;
    await expect(service.addRelation('nope', { ...request, relatedId: other.id! })).rejects.toMatchObject({ key: 'gameNotFound' });
    await expect(service.addRelation(other.id!, { ...request, relatedId: 'nope' })).rejects.toMatchObject({ key: 'gameNotFound' });
    await expect(service.addRelation(other.id!, { ...request, relatedId: other.id! })).rejects.toMatchObject({ key: 'relationSelf' });
    for (const reverse of [false, true]) {
      await expect(service.addRelation(other.id!, { relatedId: expansion.id!, type: 'standalone', reverse })).rejects.toMatchObject({
        key: 'relationExpansion',
      });
    }
  });

  it('never turns an expansion link into a relation', async () => {
    const { store, service } = setup([bggGame({ bggId: 100, name: 'Other' })]);
    await service.syncBgg('kevin', 'en');
    const expansion = await service.saveBggItem(
      bggGame({ bggId: 101, kind: 'expansion', name: 'Other: Harbour', baseGameIds: [100] } as Partial<BggItem>),
    );
    const [harbour] = await store.findGames({ bggIds: [101] });
    const [other] = await store.findGames({ bggIds: [100] });
    await store.replaceCatalogRelations([{ gameId: harbour.id!, relatedId: other.id!, type: 'standalone', source: 'catalog' }]);
    await store.addBggRelations([{ gameId: harbour.id!, relatedId: other.id!, type: 'reimplementation', source: 'bgg' }]);
    expect(await store.findRelations(other.id!)).toEqual([]);
    expect((await service.item(100, 'en')).expansions).toMatchObject([{ id: expansion.id }]);
  });

  it('links the re-editions of a BGG collection synced in one go', async () => {
    const { service } = setup([
      bggGame({ bggId: 300, name: 'Lancashire', implementations: { reimplements: [], reimplementedBy: [301] } } as Partial<BggItem>),
      bggGame({ bggId: 301, name: 'Birmingham', implementations: { reimplements: [300], reimplementedBy: [] } } as Partial<BggItem>),
    ]);
    await service.syncBgg('kevin', 'en');
    expect((await service.item(301, 'en')).relations).toMatchObject([{ type: 'reimplementation', reverse: false }]);
    expect((await service.item(300, 'en')).relations).toMatchObject([{ type: 'reimplementation', reverse: true }]);
  });

  it('returns the full BGG data of a single item only, not in the library listings', async () => {
    const { games, service } = setup([bggGame({ bggId: 100, name: 'Other', bgg: details })]);
    await service.syncCatalog(games.all());
    const lib = await service.syncBgg('kevin', 'en');
    expect(lib.items[0]).not.toHaveProperty('bgg');
    // The BGG minimum age stands in for the game.yml one
    expect(lib.items[0].age).toBe(12);
    expect((await service.bggGames('en'))[0]).not.toHaveProperty('bgg');
    expect((await service.item(100, 'en')).bgg).toEqual(details);
  });

  it('gives an imported BGG game an id made of its name and year, kept on later imports', async () => {
    const { service } = setup();
    const item = await service.saveBggItem(bggGame({ bggId: 100, name: 'Brass: Birmingham', year: 2018 }));
    expect(item).toMatchObject({ id: 'brass-birmingham-2018', bggId: 100, slug: undefined });
    const again = await service.saveBggItem(bggGame({ bggId: 100, name: 'Brass – Birmingham (renamed)', year: 2018 }));
    expect(again.id).toBe('brass-birmingham-2018');
    // The synced collection gives ids too
    expect((await service.item(100)).id).toBe('brass-birmingham-2018');
    // Found by its id too
    expect(await service.item('brass-birmingham-2018')).toMatchObject({ bggId: 100 });
  });

  it('appends the BGG id to an id already taken', async () => {
    const { games, service } = setup([
      bggGame({ bggId: 100, name: 'Twin', year: 2020 }),
      bggGame({ bggId: 101, name: 'Twin', year: 2020 }),
    ]);
    await service.syncCatalog(games.all());
    const lib = await service.syncBgg('kevin', 'en');
    expect(lib.items.map((i) => [i.bggId, i.id])).toEqual(expect.arrayContaining([[100, 'twin-2020'], [101, 'twin-2020-101']]));
    // The folder name of a catalogue game is never reused either
    const clash = await service.saveBggItem(bggGame({ bggId: 7, name: 'Mist Merchants', year: 2020 }));
    expect(clash.id).toBe(`${slug}-7`);
  });

  it('uses the folder name as id of a catalogue game imported from BGG', async () => {
    const { service } = setup();
    await service.syncCatalog(new Map([[slug, fixture(42)]]));
    expect(await service.saveBggItem(bggGame())).toMatchObject({ id: slug, slug });
  });

  it('keeps the generated id when the game gets a games/ folder of the same name', async () => {
    const { store, service } = setup();
    await service.saveBggItem(bggGame({ name: 'Mist Merchants', year: 2020 }));
    await service.syncCatalog(new Map([[slug, fixture(42)]]));
    const rows = await store.findGames({ slugs: [slug] });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ bggId: 42, slug, catalog: { slug } });
  });

  it('moves the generated id of a BGG game aside for a games/ folder of the same name', async () => {
    const { store, service } = setup();
    // Same name and year on BGG, but the folder (without BGG id) is another game
    await service.saveBggItem(bggGame({ bggId: 7, name: 'Mist Merchants', year: 2020 }));
    await service.syncCatalog(new Map([[slug, fixture()]]));
    const [bggRow] = await store.findGames({ bggIds: [7] });
    expect(bggRow.slug).toBe(`${slug}-7`);
    expect(bggRow.catalog).toBeUndefined();
    const [catalogRow] = await store.findGames({ slugs: [slug] });
    expect(catalogRow).toMatchObject({ bggId: undefined, catalog: { slug } });
  });

  it('lists the supported games from the database only, the files adding the features', async () => {
    const { games, store, service } = setup();
    // A games/ folder that was not seeded is not listed
    expect(await service.catalogGames('en')).toEqual([]);
    await service.syncCatalog(games.all());
    const [listed] = await service.catalogGames('de');
    const files = games.all().get(slug)!.de.summary;
    expect(listed).toEqual(files);
    // The listing follows the database, not game.yml: the files only bring the features
    const [row] = await store.findGames({ slugs: [slug] });
    await store.upsertGames([{ ...row, maxPlayers: 6 }]);
    games.all = () => new Map();
    expect(await service.catalogGames('de')).toEqual([
      expect.objectContaining({ slug, name: 'Die Nebelhändler', players: { min: files.players.min, max: 6 }, features: [] }),
    ]);
  });

  it('gives the BGG rank of its row to the page of a supported game', async () => {
    const { games, store, service } = setup();
    await service.syncCatalog(games.all());
    expect((await service.catalogDetail(slug, 'en')).bggRank).toBeUndefined();
    const [row] = await store.findGames({ slugs: [slug] });
    await store.upsertGames([{ ...row, rank: 7 }]);
    expect((await service.catalogDetail(slug, 'en')).bggRank).toBe(7);
  });

  it('copies every translatable game.yml value per locale, with the available locales', () => {
    const c = catalogRecord(fixture()).catalog!;
    // fr (the game's language) + its en, de and es translations
    expect(c.locales).toEqual(['en', 'fr', 'de', 'es']);
    expect(c.texts.de).toMatchObject({ name: 'Die Nebelhändler', locale: 'de' });
    expect(c.texts.fr).toMatchObject({ name: 'Les Marchands de Brume', locale: 'fr' });
  });

  it('serves the page of a supported game with its game.yml data from the database only', async () => {
    const { games, store, service } = setup();
    await expect(service.catalogDetail(slug, 'en')).rejects.toMatchObject({ key: 'gameNotFound', status: 404 });
    await service.syncCatalog(games.all());
    const [row] = await store.findGames({ slugs: [slug] });
    const c = row.catalog!;
    await store.upsertGames([
      {
        ...row,
        maxPlayers: 6,
        catalog: {
          ...c,
          designers: ['Someone Else'],
          texts: { ...c.texts, de: { ...c.texts.de!, description: 'Aus der Datenbank' } },
        },
      },
    ]);
    const [expansion] = await store.findGames({ ids: [c.expansions[0].id] });
    await store.upsertGames([{ ...expansion, names: { ...expansion.names, de: 'DB' } }]);
    const detail = await service.catalogDetail(slug, 'de');
    expect(detail).toMatchObject({
      name: 'Die Nebelhändler',
      players: { min: 1, max: 6 },
      designers: ['Someone Else'],
      description: 'Aus der Datenbank',
      expansions: [{ id: exp, name: 'DB' }],
      locale: 'de',
    });
    // The companion content still comes from the folder
    expect(detail.setup?.steps.length).toBeGreaterThan(0);
    expect(detail.rules.length).toBeGreaterThan(0);
    // Without its folder, the page keeps its game.yml data and has no companion content
    games.all = () => new Map();
    expect(await service.catalogDetail(slug, 'de')).toMatchObject({ name: 'Die Nebelhändler', rules: [], setup: undefined });
  });

  it('checks the requested expansions against the database row', async () => {
    const { games, store, service } = setup();
    await service.syncCatalog(games.all());
    const game = await service.catalogGame(slug, 'en');
    expect(() => assertExpansions(game, [exp])).not.toThrow();
    expect(() => assertExpansions(game, ['nope'])).toThrow(expect.objectContaining({ key: 'unknownExpansions' }));
    const [row] = await store.findGames({ slugs: [slug] });
    await store.upsertGames([{ ...row, catalog: { ...row.catalog!, expansions: [] } }]);
    const updated = await service.catalogGame(slug, 'en');
    expect(() => assertExpansions(updated, [exp])).toThrow();
  });

  it('only adds a game of the database to the manual selection', async () => {
    const { games, service } = setup();
    await expect(service.setManual('kevin', slug, true)).rejects.toMatchObject({ key: 'gameNotFound', status: 404 });
    await service.syncCatalog(games.all());
    await expect(service.setManual('kevin', slug, true, ['nope'])).rejects.toMatchObject({ key: 'unknownExpansions' });
    expect((await service.setManual('kevin', slug, true)).items).toHaveLength(1);
  });

  it('adds and removes a game only known from BGG by hand, never an expansion', async () => {
    const expansion: LibraryItem = { bggId: 43, kind: 'expansion', name: 'Mist: Lighthouses', year: 2021 };
    const { service } = setup([bggGame({ bggId: 100, name: 'Other', year: 2001 }), expansion]);
    await service.syncBgg('someone');
    const added = await service.setManual('kevin', 'other-2001', true);
    expect(added.items).toEqual([expect.objectContaining({ id: 'other-2001' })]);
    // Expansions picked by hand only exist for the supported games
    await expect(service.setManual('kevin', 'other-2001', true, ['x'])).rejects.toMatchObject({ key: 'unknownExpansions' });
    await expect(service.setManual('kevin', 'mist-lighthouses-2021', true)).rejects.toMatchObject({ key: 'gameNotFound' });
    expect((await service.setManual('kevin', 'other-2001', false)).items).toEqual([]);
  });

  it('adds the BGG games to the same list as the games added by hand: removable, added back by the next sync', async () => {
    const collection = [bggGame({ bggId: 100, name: 'Other', year: 2001 })];
    const { store, service } = setup(collection);
    await service.syncBgg('kevin');
    expect((await store.get('kevin'))!.manual.games).toEqual(['other-2001']);
    expect((await service.setManual('kevin', 'other-2001', false)).items).toEqual([]);
    expect((await service.syncBgg('kevin')).items).toEqual([expect.objectContaining({ id: 'other-2001' })]);
    // A game gone from the BGG collection stays in the library
    collection.length = 0;
    expect((await service.syncBgg('kevin')).items).toHaveLength(1);
  });

  it('marks and unmarks favourite games, owned or not', async () => {
    const { games, service } = setup([bggGame({ bggId: 100, name: 'Other', year: 2001 })]);
    await service.syncCatalog(games.all());
    await service.syncBgg('someone');
    expect((await service.get('kevin')).favorites).toEqual([]);
    await service.setFavorite('Kevin', slug, true);
    const lib = await service.setFavorite('kevin', 'other-2001', true);
    expect(lib.favorites).toEqual(['mist-merchants-2020', 'other-2001']);
    // A favourite is not owned
    expect(lib.items).toEqual([]);
    // Marking twice keeps one entry
    expect((await service.setFavorite('kevin', slug, true)).favorites).toHaveLength(2);
    expect((await service.setFavorite('kevin', slug, false)).favorites).toEqual(['other-2001']);
    await expect(service.setFavorite('kevin', 'nope', true)).rejects.toMatchObject({ key: 'gameNotFound', status: 404 });
  });

  it('records a page view only for a game of the games table', async () => {
    const { games, service, popularity } = setup();
    await service.syncCatalog(games.all());
    await service.recordView(slug);
    await expect(service.recordView('made-up-1999')).rejects.toMatchObject({ key: 'gameNotFound', status: 404 });
    await expect(service.recordView(exp)).rejects.toMatchObject({ key: 'gameNotFound' });
    expect((await popularity.scores('all')).entries.map((e) => [e.id, e.views])).toEqual([[slug, 1]]);
  });

  it('keeps every change of concurrent favourite and manual updates', async () => {
    const { games, service } = setup([bggGame({ bggId: 100, name: 'Other', year: 2001 })]);
    await service.syncCatalog(games.all());
    await service.syncBgg('someone');
    await Promise.all([
      service.setFavorite('kevin', slug, true),
      service.setFavorite('kevin', 'other-2001', true),
      service.setManual('kevin', slug, true),
      service.setManual('kevin', 'other-2001', true),
    ]);
    const lib = await service.get('kevin');
    expect(lib.favorites).toEqual(['mist-merchants-2020', 'other-2001']);
    expect(new Set(lib.items.map((i) => i.id))).toEqual(new Set(['mist-merchants-2020', 'other-2001']));
  });

  it('merges the favourites when an account claims an anonymous library', async () => {
    const { games, service } = setup([bggGame({ bggId: 100, name: 'Other', year: 2001 })]);
    await service.syncCatalog(games.all());
    await service.syncBgg('someone');
    await service.setFavorite('anon', slug, true);
    await service.setFavorite('user:1', 'other-2001', true);
    await service.setFavorite('user:1', slug, true);
    await service.moveOwner('anon', 'user:1');
    expect((await service.get('user:1')).favorites).toEqual(['mist-merchants-2020', 'other-2001']);
    expect((await service.get('anon')).favorites).toEqual([]);
  });

  it('fills an in-memory store from games/ at start-up', async () => {
    const { store, service } = setup();
    service.onModuleInit();
    expect(await service.catalogGames('en')).toHaveLength(1);
    expect(store.persistent).toBe(false);
  });

  it('only inserts the missing games/ games into a persistent store, never updates the existing rows', async () => {
    const { games, store, service } = setup();
    Object.defineProperty(store, 'persistent', { value: true });
    // Start-up on an empty database: the games/ data is inserted
    service.onModuleInit();
    expect((await service.catalogGames('en')).map((g) => g.slug)).toEqual([slug]);
    // A row edited in the database is kept as is by the next start-up or reload
    const [row] = await store.findGames({ slugs: [slug] });
    await store.upsertGames([{ ...row, name: 'Edited in the database' }]);
    expect(await service.insertMissingCatalog(games.all())).toEqual([]);
    games.reload();
    const [kept] = await store.findGames({ slugs: [slug] });
    expect(kept.name).toBe('Edited in the database');
    // A game gone from games/ keeps its row; a new folder is inserted
    const other = structuredClone(fixture());
    for (const l of LOCALES) Object.assign(other[l].summary, { slug: 'other-game', bggId: undefined });
    expect(await service.insertMissingCatalog(new Map([['other-game', other]]))).toEqual(['other-game']);
    expect((await service.catalogGames('en')).map((g) => g.slug).sort()).toEqual(['mist-merchants-2020', 'other-game']);
  });

  it('rejects an unknown BGG id with a 404', async () => {
    const { service } = setup();
    await expect(service.item(999)).rejects.toMatchObject({ key: 'bggItemNotFound', status: 404 });
  });

  it('records a popularity event when a game is added by hand, not on re-add or removal', async () => {
    const { games, service, popularity } = setup();
    await service.syncCatalog(games.all());
    const record = vi.spyOn(popularity, 'record');
    await service.setManual('kevin', slug, true);
    await service.setManual('kevin', slug, true, [exp]);
    await service.setManual('kevin', slug, false);
    expect(record).toHaveBeenCalledTimes(1);
    expect(record).toHaveBeenCalledWith('library', [slug]);
    expect((await popularity.scores('all')).entries).toEqual([
      { id: slug, score: 3, views: 0, libraryAdds: 1, plays: 0 },
    ]);
  });

  it('records a popularity event for the games newly owned on BGG only', async () => {
    const expansion: LibraryItem = { bggId: 43, kind: 'expansion', name: 'Mist: Lighthouses' };
    const collection = [bggGame({ bggId: 100, name: 'Other', year: 2001 }), expansion];
    const { games, service, popularity } = setup(collection);
    await service.syncCatalog(games.all());
    const record = vi.spyOn(popularity, 'record');
    await service.syncBgg('kevin');
    expect(record).toHaveBeenLastCalledWith('library', ['other-2001']);
    // Same collection again: nothing new
    await service.syncBgg('kevin');
    expect(record).toHaveBeenLastCalledWith('library', []);
    // One more game: only that one
    collection.push(bggGame({ bggId: 101, name: 'Newer', year: 2002 }));
    await service.syncBgg('kevin');
    expect(record).toHaveBeenLastCalledWith('library', ['newer-2002']);
    expect((await popularity.scores('all')).entries.map((e) => [e.id, e.libraryAdds])).toEqual([
      ['newer-2002', 1],
      ['other-2001', 1],
    ]);
  });
});
