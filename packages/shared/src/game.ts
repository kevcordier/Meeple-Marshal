import type { FlipDeckDef } from './automa.js';
import type { Complexity } from './facts.js';
import type { Locale } from './locales.js';
import type { RoundsDef } from './rounds.js';
import type { RoundDrawDef } from './round-draw.js';

/** Content of a `games/<slug>/` folder, as returned by the API. */

export interface Range {
  min: number;
  max: number;
}

/** An expansion of a game: game.yml data, linked to its own `games` row (kind `expansion`) */
export interface Expansion {
  /** Game id (slug) of the expansion's own `games` row, declared in game.yml and used by the content conditions */
  id: string;
  name: string;
  bggId?: number;
  /** Same as `id`, set only when the expansion has BGG data: its page is `/games/<gameId>` */
  gameId?: string;
  year?: number;
  /** BGG thumbnail of the expansion */
  thumbnail?: string;
  /** Player counts it allows (game.yml): widens the game's `players` when selected, see `playerRange` */
  players?: Range;
}

/**
 * How a game derives from another one (`games_relations`): a `sequel` continues it, a `reimplementation` is a new
 * edition or reworked version of it (BGG "reimplements"), a `standalone` is a stand-alone game or expansion playable
 * without it.
 */
export const GAME_RELATION_TYPES = ['sequel', 'reimplementation', 'standalone'] as const;
export type GameRelationType = (typeof GAME_RELATION_TYPES)[number];

/**
 * `POST /api/games/:id/relations` (admin only): relates the game `:id` to another game. `reverse` has the meaning of
 * `RelatedGame.reverse`: false, the game `:id` is a `type` of `relatedId`; true, `relatedId` is a `type` of `:id`.
 * Replaces any relation already set between the two games. Answers with the new relations of the game `:id`.
 */
export interface GameRelationRequest {
  /** Game id of the other game (`RelatedGame.id`, `LibraryItem.id`) */
  relatedId: string;
  type: GameRelationType;
  reverse: boolean;
}

/** A game related to the one shown, with the way they relate */
export interface RelatedGame {
  type: GameRelationType;
  /**
   * false: the shown game is a `type` of this one (sequel to, re-edition of, standalone of it);
   * true: this one is a `type` of the shown game (its sequel, re-edition, standalone)
   */
  reverse: boolean;
  /** Game id: its page is `/games/<id>` */
  id: string;
  name: string;
  year?: number;
  thumbnail?: string;
}

/**
 * Companion features a game provides, derived from the files of its folder:
 * `rules` (rules/*.md), `setup` (setup.yml), `playAids` (play.yml, or the live round tracker of score.yml → `rounds`),
 * `score` (score.yml), `automa` (automa.yml).
 */
export const GAME_FEATURES = ['rules', 'setup', 'playAids', 'score', 'automa'] as const;
export type GameFeature = (typeof GAME_FEATURES)[number];

export interface GameSummary {
  slug: string;
  name: string;
  bggId?: number;
  players: Range;
  /** Duration in minutes */
  duration: Range;
  age?: number;
  solo: boolean;
  hasAutoma: boolean;
  /** Companion features available for this game, in `GAME_FEATURES` order */
  features: GameFeature[];
  melodiceUrl?: string;
  /** Official website of the game (absolute URL), shown in the "about the game" block */
  website?: string;
  /** BoardGameGeek page of the game (derived from `bggId`, see `bggUrl`) */
  bggUrl?: string;
  /** BoardGameGeek overall rank ("Board Game Rank"), from the `games` table; absent when not ranked or unknown */
  bggRank?: number;
  /** How heavy the game is to learn and play */
  complexity?: Complexity;
  expansions: Expansion[];
  /** The game has a theme.css file */
  hasTheme: boolean;
  /** Small BGG image of the game (cards, suggestions), from the `games` table; absent until imported from BGG */
  thumbnail?: string;
  /** First release: "YYYY", "YYYY-MM" or "YYYY-MM-DD" (see `formatReleased`) */
  released?: string;
  /** Genre / mechanics / theme tag ids (English kebab-case), labels translated by the web vocabulary */
  tags: string[];
  /** Language of the texts returned (the requested one when the game is translated, else its original language) */
  locale: Locale;
  /** Languages available for this game (original language + i18n/<lang>.yml files) */
  locales: Locale[];
}

/** Condition for a setup step or item to apply. */
export interface Condition {
  players?: Partial<Range>;
  /**
   * Required expansion id, or a list of ids meaning "any of these expansions is in play"
   * (the base game is always owned)
   */
  expansion?: string | string[];
  /**
   * Excluded expansion id, or a list of ids: the condition holds only when NONE of them is in play
   * (e.g. a base card removed by an expansion). Combined with `expansion` as a logical AND.
   */
  withoutExpansion?: string | string[];
  /**
   * Draws of previous steps: step id → accepted ids. The step only applies when
   * the referenced step drew at least one of these items (e.g. `{ board: [bird, snake] }`).
   */
  picked?: Record<string, string[]>;
  /**
   * Number of items drawn by previous steps: step id → bounds (included). A skipped step drew 0
   * (e.g. `{ spirits: { min: 5 } }` with several Spirits per player).
   */
  pickCount?: Record<string, Partial<Range>>;
}

/** Item of a drawable pool: character, module, board… */
export interface PoolItem {
  id: string;
  name: string;
  expansion?: string;
  description?: string;
  /** Free tags matched by the setup filters (e.g. a complexity level) */
  tags?: string[];
  /** Fixed difficulty added to the setup total when drawn */
  difficulty?: number;
  /** Difficulty per level (index = level, 0 = base): a level is drawn with the item (takes precedence over `difficulty`) */
  levels?: number[];
  /** Level drawn, on a resolved pick of an item with `levels` */
  level?: number;
}

/**
 * Player-facing filter on a pool: only items tagged with one of the selected options
 * (or tagged with none of the filter's options) can be drawn at random.
 */
export interface SetupFilter {
  id: string;
  /** Pool id in setup.yml (`pools`) */
  pool: string;
  label: string;
  options: { id: string; label: string }[];
}

export interface SetupChoice {
  /** Pool id in setup.yml (`pools`) */
  pool: string;
  /** Number to draw in all */
  count?: number;
  /** Number to draw per player (takes precedence over count) */
  perPlayer?: number;
  /** Most items a player may take (several characters for one player); `perPlayer` is then the least */
  maxPerPlayer?: number;
}

export interface SetupStepDef {
  id: string;
  title: string;
  /** Markdown; `{players}` is replaced by the number of players */
  text: string;
  when?: Condition;
  choose?: SetupChoice;
}

/** Step brought by a module (`modules/<id>/setup.yml`). */
export interface ModuleStepDef extends SetupStepDef {
  /**
   * Id of the game step to insert after. By default: right after the step that drew
   * the module. When the target step is already past (or skipped), the step is inserted at once too.
   */
  after?: string;
}

/**
 * Module: a pool item that has its own `modules/<id>/` folder (same id as the item).
 * When it is drawn, its steps are grafted onto the setup and its rules are added to the list.
 */
export interface ModuleDef {
  id: string;
  steps: ModuleStepDef[];
}

export interface SetupDef {
  pools: Record<string, PoolItem[]>;
  steps: SetupStepDef[];
  filters?: SetupFilter[];
  /** Modules by pool item id */
  modules?: Record<string, ModuleDef>;
}

export interface ResolvedSetupStep {
  id: string;
  title: string;
  text: string;
  picks?: PoolItem[];
  /** For each item of `picks`: true when a player chose it, false when it was drawn */
  chosen?: boolean[];
  /** Per-player draw: picks grouped by player (index 0..n-1) */
  picksByPlayer?: PoolItem[][];
  /** Module that brought this step */
  module?: string;
}

export interface ResolvedSetup {
  slug: string;
  players: number;
  expansions: string[];
  seed: number;
  steps: ResolvedSetupStep[];
  /** Drawn modules, in order (to show only their rules) */
  modules: string[];
  /** Total difficulty of the picks, when the game's pools carry difficulties */
  difficulty?: number;
}

export interface ScoreCategory {
  id: string;
  label: string;
  /** Points = entered value × multiplier (1 by default) */
  multiplier?: number;
  /** Or a scale: entered value → points (e.g. sets) */
  table?: Record<string, number>;
  hint?: string;
  expansion?: string;
}

export interface ScoreDef {
  categories: ScoreCategory[];
  /** Category ids used to break ties, in order */
  tiebreakers?: string[];
  /**
   * Markdown text of the official tiebreak rule, shown when players tie for first place so they can apply it
   * and pick the winner by hand
   */
  tiebreakRule?: string;
  lowestWins?: boolean;
  /** Live round scoring on the Play page (shown instead of the `play.yml` aids), see `rounds.ts` */
  rounds?: RoundsDef;
}

export interface RuleSection {
  id: string;
  /** Original markdown file */
  chapter: string;
  title: string;
  level: number;
  markdown: string;
  /** Module the section comes from (absent = rules of the game) */
  module?: string;
}

export interface AutomaCard {
  id: string;
  title: string;
  text: string;
  expansion?: string;
  /**
   * The card is in the deck only when this holds (player count, expansions in play or absent); `picked` is not
   * allowed (an automa deck does not depend on setup draws). With no `players` given, the deck is dealt for 1 player.
   */
  when?: Omit<Condition, 'picked'>;
  /** Drawing this card reshuffles the whole deck (this card included) before the next draw */
  reshuffle?: boolean;
  /** Harder versions of the card by difficulty variant id (`automa.yml` → `difficulty.variants`) */
  variants?: Record<string, { title: string; text: string }>;
}

/** A die a reaction-table automa rolls (Concordia Solitaria's Contrarius); `faces` in order, a face may repeat. */
export interface AutomaDie {
  id: string;
  name: string;
  faces: string[];
  /** Face → text shown for it; a face without a label is shown as written (numbered dice) */
  labels?: Record<string, string>;
}

/** One choice of a reaction ("You produced" / "You took the cash"). */
export interface AutomaReactionOption {
  id: string;
  label: string;
  text?: string;
  /** Die ids rolled, in order */
  dice?: string[];
}

/**
 * What the automa does after the human played this card (`automa.yml` → `reactions`): a `text`, or `options` the
 * player picks from, each possibly rolling `dice`.
 */
export interface AutomaReaction {
  id: string;
  title: string;
  text?: string;
  dice?: string[];
  options?: AutomaReactionOption[];
  expansion?: string;
  when?: Omit<Condition, 'picked'>;
}

/** A harder version some cards have (Arnak: red tiles, purple tiles). */
export interface AutomaVariant {
  id: string;
  /** Name of the picker, e.g. "Red tiles" */
  label: string;
  /** Badge shown on a card dealt in this version, e.g. "Red" */
  tag?: string;
  /** CSS color of the badge and card border */
  color?: string;
  /** Difficulty points per card dealt in this version */
  points: number;
  /** Only offered with this expansion in play */
  expansion?: string;
}

/** Difficulty of a card-deck automa: the player picks how many cards are dealt in each harder variant. */
export interface AutomaDifficulty {
  /** Name of the total level, e.g. "Difficulty" */
  label: string;
  variants: AutomaVariant[];
}

/** Tiebreaker shown with each drawn card (Arnak's decision arrow); the options are spread evenly over the deck. */
export interface AutomaTiebreaker {
  label: string;
  options: { id: string; label: string }[];
}

/** A card of a dealt automa deck, in its chosen version. */
export interface AutomaDrawnCard {
  id: string;
  title: string;
  text: string;
  /** Id of the difficulty variant the card is dealt in (absent: normal version) */
  variant?: string;
  /** Label of the tiebreaker option shown with this card */
  tiebreaker?: string;
  /** Reshuffle card: the whole deck is reshuffled before the next draw */
  reshuffle?: boolean;
}

/** `GET /api/games/:slug/automa/deck`: a shuffled card deck, or a flip-deck definition. */
export interface AutomaDeck {
  name: string;
  intro?: string;
  reshuffle: boolean;
  seed: number;
  cards: AutomaDrawnCard[];
  flipDeck?: FlipDeckDef;
  /**
   * Present when some cards have harder variants (those of expansions in play): `max` = how many cards can be dealt in
   * that variant, `cards` = how many cards have at least one variant (the most that can be dealt hard in all)
   */
  difficulty?: { label: string; variants: (AutomaVariant & { max: number })[]; cards: number };
  /** Card id → variant id it is dealt in (pass it back to keep the same difficulty on a reshuffle) */
  variants: Record<string, string>;
  /** Name of the tiebreaker shown with each card */
  tiebreaker?: string;
  /** Cards dealt at each new round (rival objectives), when its expansion is in play; see round-draw.ts */
  roundDraw?: RoundDrawDef;
  /** Reaction-table automa: its reactions available with these players and expansions (`cards` is then empty) */
  reactions?: AutomaReaction[];
  dice?: AutomaDie[];
  /** Reaction table: question above the reactions (default: the app's "Which card did you play?") */
  prompt?: string;
  /** Reaction table: question above a reaction's options, `{card}` = the reaction's title (default: the app's own) */
  optionPrompt?: string;
}

export interface AutomaDef {
  name: string;
  intro?: string;
  /** Human player counts the automa is played with (`automa.yml` → `players`); absent = any count */
  players?: Partial<Range>;
  /** Seats it takes in the turn order: one number, or per human player count (missing count = 1) */
  seats?: AutomaSeats;
  /** Card deck drawn one card at a time (empty for a flip-deck automa) */
  cards: AutomaCard[];
  difficulty?: AutomaDifficulty;
  tiebreaker?: AutomaTiebreaker;
  /** Cards dealt at each new round (rival objectives), see round-draw.ts */
  roundDraw?: RoundDrawDef;
  /** Module automa: the game's own automa plus these cards (merged at load, see games.service) */
  extendsGame?: boolean;
  /** Simulated deck of colored cards (Mage Knight's Dummy player), see automa.ts */
  flipDeck?: FlipDeckDef;
  /** Shuffle again when the draw pile is empty */
  reshuffle?: boolean;
  /** Cards set aside unseen at every shuffle, the game's start included (they are not dealt) */
  setAside?: number;
  /** Offered only with this expansion in play */
  expansion?: string;
  /** Reaction-table automa: it reacts to the card the human played (no deck), see `rollDice` */
  reactions?: AutomaReaction[];
  dice?: AutomaDie[];
  /** Reaction table only: question above the reactions */
  prompt?: string;
  /** Reaction table only: question above a reaction's options, may contain `{card}` */
  optionPrompt?: string;
}

/** Step of the sequence of a turn or a round (`play.yml` → `turn`). */
export interface PlayAidStep {
  id: string;
  title: string;
  /** Markdown */
  text: string;
  when?: Condition;
}

/** Action available during the game (`play.yml` → `actions`). */
export interface PlayAction {
  id: string;
  title: string;
  /** Markdown */
  text: string;
  /** Small label shown next to the title, e.g. "Main action", "Free action" */
  tag?: string;
  when?: Condition;
}

/** Play aids shown during a game (`play.yml`). */
export interface PlayAidDef {
  /** Number of rounds (absent = no limit) */
  rounds?: number;
  /** The first player moves to the next player at each new round */
  rotateFirstPlayer: boolean;
  turn: PlayAidStep[];
  actions: PlayAction[];
}

/** People and companies credited for a game (names, never translated). */
export interface GameCredits {
  designers: string[];
  developers: string[];
  artists: string[];
  publishers: string[];
}

/** An automa the game offers: the game's own one (no `module`) or the one a module (scenario) brings. */
export interface AutomaChoice {
  /** Module id (`modules/<id>/automa.yml`); absent = the game's `automa.yml` */
  module?: string;
  name: string;
  /** Human player counts it is played with (absent = any count), see `automaPlays` */
  players?: Partial<Range>;
  /** Seats it takes in the turn order (absent = 1), see `automaSeats` */
  seats?: AutomaSeats;
  /** Offered only with this expansion in play, see `automaPlays` */
  expansion?: string;
}

/** Automa seats in the turn order: one number, or a number per human player count (Dune: 2 rivals solo, 1 at 2) */
export type AutomaSeats = number | Record<string, number>;

export interface GameDetail extends GameSummary, GameCredits {
  description?: string;
  /** Games this one is a sequel, re-edition or standalone of, and the reverse (`games_relations`), by name */
  relations: RelatedGame[];
  /** Automas available, the game's own first (empty or absent = none) */
  automas?: AutomaChoice[];
  setup?: SetupDef;
  score?: ScoreDef;
  play?: PlayAidDef;
  rules: RuleSection[];
  /** Language of the rules returned (rules/<lang>/ when present, else the original language) */
  rulesLocale: Locale;
}
