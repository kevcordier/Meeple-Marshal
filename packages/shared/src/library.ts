import type { Complexity } from './facts.js';
import type { Expansion, RelatedGame } from './game.js';

export type LibraryItemKind = 'game' | 'expansion';

/** A BGG classification entry (mechanic…) */
export interface BggLink {
  id: number;
  name: string;
}

/** Everything else BGG knows about a game or an expansion (`thing` endpoint), saved by the sync and the imports */
export interface BggDetails {
  /** BGG description, plain text (paragraphs separated by line breaks), in English */
  description?: string;
  /** Full-size image URL (`LibraryItem.thumbnail` is the small one) */
  image?: string;
  /** Minimum age suggested by the publisher */
  minAge?: number;
  /** Other names of the game (translations, reprints) */
  alternateNames: string[];
  designers: string[];
  artists: string[];
  publishers: string[];
  /** BGG categories (e.g. "Abstract Strategy") */
  categories: BggLink[];
  /** BGG families (e.g. "Theme: Ancient") */
  families: BggLink[];
  /** Average BGG user rating (1–10) */
  averageRating?: number;
  /** BGG "geek rating" (Bayesian average) used for the rank */
  bayesAverage?: number;
  /** Number of BGG users who rated it */
  ratingsCount?: number;
  /** Average BGG weight (1–5), `weight` being its app complexity level */
  averageWeight?: number;
}

/**
 * A game or an expansion of a library, as stored in the `games` table: BGG data, completed by the
 * `games/<slug>/game.yml` data when the app supports the game (that data wins over BGG's).
 */
export interface LibraryItem {
  /**
   * Game id: the `games/` folder name of a game the app supports, else `<bgg-name>-<year>` generated when the BGG
   * item was imported (e.g. `brass-birmingham-2018`)
   */
  id?: string;
  /** Absent for a catalogue game added by hand without BGG id */
  bggId?: number;
  kind: LibraryItemKind;
  /** Name in the requested language when the game is translated */
  name: string;
  year?: number;
  minPlayers?: number;
  maxPlayers?: number;
  /** Minutes */
  playingTime?: number;
  /** Shortest playing time (minutes) */
  minPlayTime?: number;
  /** Longest playing time (minutes) */
  maxPlayTime?: number;
  /** BoardGameGeek overall rank ("Board Game Rank"); absent when not ranked */
  rank?: number;
  /** Complexity: `complexity` of game.yml, else derived from the BGG average weight */
  weight?: Complexity;
  /** Tag ids of the app vocabulary (game.yml `tags`, else mapped from the BGG families, categories and mechanics) */
  tags?: string[];
  /** BGG board game mechanics (e.g. "Set Collection") */
  mechanics?: BggLink[];
  /** Minimum age (game.yml) */
  age?: number;
  /** Playable solo (game.yml) */
  solo?: boolean;
  thumbnail?: string;
  /** Full BGG data; only returned for a single item (`GET /api/bgg/items/:id`), never in a library listing */
  bgg?: BggDetails;
  /** Slug of the matching games/ folder, when the app supports the game */
  slug?: string;
  /**
   * Base games of an expansion: catalogue games listing it in game.yml (`games_relations` expansion) and games linked to it on
   * BGG (either side of the link), name in the requested language. Only returned for a single item
   * (`GET /api/bgg/items/:id`)
   */
  baseGames?: BaseGame[];
  /**
   * Expansions of a game the app does not support (`games_relations` expansion links of its row); only returned for a single
   * item (`GET /api/bgg/items/:id`), absent when none
   */
  expansions?: Expansion[];
  /**
   * Games this one is a sequel, re-edition or standalone of, and the reverse (`games_relations`); only returned for a
   * single item (`GET /api/bgg/items/:id`), absent when none
   */
  relations?: RelatedGame[];
}

/** A game an expansion belongs to */
export interface BaseGame {
  /** Game id: its page is `/games/<id>` */
  id: string;
  name: string;
}

/** The games of a library, added by hand or by a BGG sync (one list: a game removed by hand can be removed whatever its origin) */
export interface ManualSelection {
  /** Game ids */
  games: string[];
  /** Game slug → owned expansion ids (see game.yml) */
  expansions: Record<string, string[]>;
}

export interface Library {
  username: string;
  syncedAt?: string;
  items: LibraryItem[];
  /** Game slug → owned expansion ids */
  ownedExpansions: Record<string, string[]>;
  /** Favourite game slugs, owned or not */
  favorites: string[];
}

/** Body of `PUT /api/library/:username/games/:id` */
export interface OwnedRequest {
  owned: boolean;
  /** Owned expansions picked by hand (supported games only) */
  expansions?: string[];
}

/** Body of `PUT /api/library/:username/favorites/:id` */
export interface FavoriteRequest {
  favorite: boolean;
}

/**
 * Steps of a BGG game import, in order: waiting to start, downloading the BGG data, writing the `games` row, finished.
 * A failed import stays on the step that failed.
 */
export const BGG_IMPORT_STEPS = ['queued', 'fetching', 'saving', 'done'] as const;
export type BggImportStep = (typeof BGG_IMPORT_STEPS)[number];
export type BggImportStatus = 'running' | 'done' | 'failed';

export interface BggImportRequest {
  bggId: number;
}

/** An import of a BGG game or expansion into the shared `games` table, run in the background */
export interface BggImport {
  id: string;
  bggId: number;
  status: BggImportStatus;
  step: BggImportStep;
  /** Error message in the request language (failed import) */
  error?: string;
  /** The imported game (finished import) */
  item?: LibraryItem;
}
