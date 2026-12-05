import { COMPLEXITIES, GAME_RELATION_TYPES, type LibraryItemKind, type Locale, type ManualSelection } from '@meeple-marshal/shared';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const libraries = pgTable('libraries', {
  username: text('username').primaryKey(),
  syncedAt: timestamp('synced_at', { withTimezone: true }),
  manual: jsonb('manual').$type<ManualSelection>().notNull().default({ games: [], expansions: {} }),
  favorites: text('favorites').array().notNull().default([]),
});

/** Complexity of a game: game.yml `complexity`, else derived from the BGG average weight */
export const complexity = pgEnum('complexity', COMPLEXITIES);

/**
 * Games and expansions, shared by every library: the source of the library listing and of the picker.
 * BGG data (collection sync) completed by the `games/<slug>/game.yml` data, which wins when both exist: the columns
 * shared by both sources (description, age, credits) hold the game.yml value on a catalogue row, else BGG's.
 */
export const games = pgTable('games', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  /** Absent for a catalogue game without BGG id */
  bggId: integer('bgg_id').unique(),
  kind: text('kind').$type<LibraryItemKind>().notNull(),
  /** Name in the game's own language (translations in `games_translations`) */
  name: text('name').notNull(),
  year: integer('year'),
  minPlayers: integer('min_players'),
  maxPlayers: integer('max_players'),
  playingTime: integer('playing_time'),
  minPlayTime: integer('min_play_time'),
  maxPlayTime: integer('max_play_time'),
  weight: complexity('weight'),
  /** BGG overall rank, null when not ranked */
  bggRank: integer('bgg_rank'),
  thumbnail: text('thumbnail'),
  /** Full-size BGG image (`thumbnail` is the small one) */
  image: text('image'),
  /** Other BGG names of the game (translations, reprints) */
  alternateNames: text('alternate_names').array(),
  /** Average BGG user rating (1–10) */
  averageRating: real('average_rating'),
  /** BGG "geek rating" (Bayesian average) used for the rank */
  bayesAverage: real('bayes_average'),
  /** Number of BGG users who rated it */
  ratingsCount: integer('ratings_count'),
  /** Average BGG weight (1–5), `weight` being its complexity level */
  averageWeight: real('average_weight'),
  // game.yml data, set when the app supports the game (description, age and credits: BGG's on other rows)
  slug: text('slug').unique(),
  lang: text('lang').$type<Locale>(),
  /** App locales the game is available in (its own language + translated texts or rules) */
  locales: text('locales').array().$type<Locale[]>(),
  age: integer('age'),
  solo: boolean('solo'),
  released: text('released'),
  description: text('description'),
  website: text('website'),
  melodiceUrl: text('melodice_url'),
  designers: text('designers').array(),
  developers: text('developers').array(),
  artists: text('artists').array(),
  publishers: text('publishers').array(),
});

/**
 * Texts of a catalogue game in each app locale (the game.yml values when not translated): name, description and
 * localized links. An expansion of a catalogue game only has its name here.
 */
export const gamesTranslations = pgTable(
  'games_translations',
  {
    itemId: integer('item_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    locale: text('locale').$type<Locale>().notNull(),
    name: text('name').notNull(),
    description: text('description'),
    website: text('website'),
    /** Language the texts of this row are written in: `locale` when translated, else the game's language */
    textLocale: text('text_locale').$type<Locale>(),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.locale] })],
);

/**
 * Kinds of `games_relations` links: `expansion` (the row is an expansion of the related game, shown in the expansions
 * of the game page) and the relations between games of `GAME_RELATION_TYPES` (shown as related games)
 */
export const GAME_LINK_TYPES = ['expansion', ...GAME_RELATION_TYPES] as const;
export type GameLinkType = (typeof GAME_LINK_TYPES)[number];
export const gameRelationType = pgEnum('game_relation_type', GAME_LINK_TYPES);

/**
 * Where a `games_relations` link comes from: the game.yml data (`relations`, or `expansions` of a catalogue game), or
 * a BGG link (re-editions, expansions linked at the sync of the expansion), or an admin of the app (game page form;
 * never replaced by a game.yml or BGG link)
 */
export const RELATION_SOURCES = ['catalog', 'bgg', 'admin'] as const;
export type RelationSource = (typeof RELATION_SOURCES)[number];
export const gameRelationSource = pgEnum('game_relation_source', RELATION_SOURCES);

/**
 * Every link between two games: `game_id` is a `type` of `related_id` (an expansion of it, a sequel to it, a
 * re-edition of it, a standalone of it). One link per ordered pair.
 * - `expansion`: written with the base game row (game.yml `expansions` of a catalogue game, in game.yml order, else
 *   the links already saved) and by the BGG sync of an expansion (appended); `position` orders the expansions of a
 *   game. A catalogue game keeps its game.yml expansions only.
 * - sequel / reimplementation / standalone: a game.yml relation replaces a BGG one for the same pair, a BGG link never
 *   replaces a game.yml one; `position` is null.
 * Both rows must exist: a link to a game not saved yet is skipped.
 */
export const gamesRelations = pgTable(
  'games_relations',
  {
    gameId: integer('game_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    relatedId: integer('related_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    type: gameRelationType('type').notNull(),
    source: gameRelationSource('source').notNull(),
    /** Order of an expansion among the expansions of its base game (game.yml order, then sync order) */
    position: integer('position'),
  },
  (t) => [primaryKey({ columns: [t.gameId, t.relatedId] }), index('games_relations_related_id').on(t.relatedId)],
);

/** Tag vocabulary ids (`TAGS` in @meeple-marshal/shared, plus any id used by a game.yml) */
export const tags = pgTable('tags', {
  id: text('id').primaryKey(),
});

export const gamesTags = pgTable(
  'games_tags',
  {
    itemId: integer('item_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    tagId: text('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.tagId] })],
);

/** BGG board game mechanics */
export const mechanics = pgTable('mechanics', {
  /** BGG id */
  id: integer('id').primaryKey(),
  name: text('name').notNull(),
});

export const gamesMechanics = pgTable(
  'games_mechanics',
  {
    itemId: integer('item_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    mechanicId: integer('mechanic_id')
      .notNull()
      .references(() => mechanics.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.mechanicId] })],
);

/** Games and expansions a user owns on BGG */
export const libraryItems = pgTable(
  'library_items',
  {
    username: text('username')
      .notNull()
      .references(() => libraries.username, { onDelete: 'cascade' }),
    itemId: integer('item_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.username, t.itemId] })],
);

/** BGG board game categories */
export const categories = pgTable('categories', {
  /** BGG id */
  id: integer('id').primaryKey(),
  name: text('name').notNull(),
});

export const gamesCategories = pgTable(
  'games_categories',
  {
    itemId: integer('item_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.categoryId] })],
);

/** BGG board game families */
export const families = pgTable('families', {
  /** BGG id */
  id: integer('id').primaryKey(),
  name: text('name').notNull(),
});

export const gamesFamilies = pgTable(
  'games_families',
  {
    itemId: integer('item_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    familyId: integer('family_id')
      .notNull()
      .references(() => families.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.familyId] })],
);
