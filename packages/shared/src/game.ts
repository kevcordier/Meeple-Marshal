import type { FlipDeckDef } from './automa.js';
import type { Complexity } from './facts.js';
import type { Locale } from './locales.js';
import type { RoundsDef } from './rounds.js';
import type { RoundDrawDef } from './round-draw.js';

/** Contenu d'un dossier `games/<slug>/`, tel que renvoyé par l'API. */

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
  /** Durée en minutes */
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
  /** Le jeu a un fichier theme.css */
  hasTheme: boolean;
  /** Small BGG image of the game (cards, suggestions), from the `games` table; absent until imported from BGG */
  thumbnail?: string;
  /** First release: "YYYY", "YYYY-MM" or "YYYY-MM-DD" (see `formatReleased`) */
  released?: string;
  /** Genre / mechanics / theme tag ids (English kebab-case), labels translated by the web vocabulary */
  tags: string[];
  /** Langue des textes renvoyés (celle demandée si le jeu est traduit, sinon sa langue d'origine) */
  locale: Locale;
  /** Langues disponibles pour ce jeu (langue d'origine + fichiers i18n/<langue>.yml) */
  locales: Locale[];
}

/** Condition d'application d'une étape ou d'un élément de setup. */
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
   * Tirages d'étapes précédentes : id d'étape → ids acceptés. L'étape ne s'applique que si
   * l'étape référencée a tiré au moins un de ces éléments (ex. `{ board: [bird, snake] }`).
   */
  picked?: Record<string, string[]>;
}

/** Élément d'une réserve tirable : personnage, module, plateau… */
export interface PoolItem {
  id: string;
  name: string;
  expansion?: string;
  description?: string;
}

export interface SetupChoice {
  /** Id de la réserve dans setup.yml (`pools`) */
  pool: string;
  /** Nombre à tirer au total */
  count?: number;
  /** Nombre à tirer par joueur (prioritaire sur count) */
  perPlayer?: number;
}

export interface SetupStepDef {
  id: string;
  title: string;
  /** Markdown ; `{players}` est remplacé par le nombre de joueurs */
  text: string;
  when?: Condition;
  choose?: SetupChoice;
}

/** Étape apportée par un module (`modules/<id>/setup.yml`). */
export interface ModuleStepDef extends SetupStepDef {
  /**
   * Id de l'étape du jeu après laquelle s'insérer. Par défaut : juste après l'étape qui a tiré
   * le module. Si l'étape visée est déjà passée (ou ignorée), l'étape s'insère aussi tout de suite.
   */
  after?: string;
}

/**
 * Module : élément de réserve qui a son propre dossier `modules/<id>/` (même id que l'élément).
 * Quand il est tiré, ses étapes se greffent au setup et ses règles s'ajoutent à la liste.
 */
export interface ModuleDef {
  id: string;
  steps: ModuleStepDef[];
}

export interface SetupDef {
  pools: Record<string, PoolItem[]>;
  steps: SetupStepDef[];
  /** Modules par id d'élément de réserve */
  modules?: Record<string, ModuleDef>;
}

export interface ResolvedSetupStep {
  id: string;
  title: string;
  text: string;
  picks?: PoolItem[];
  /** Pour chaque élément de `picks` : true s'il a été choisi par un joueur, false s'il a été tiré */
  chosen?: boolean[];
  /** Tirage par joueur : picks regroupés par joueur (index 0..n-1) */
  picksByPlayer?: PoolItem[][];
  /** Module qui a apporté cette étape */
  module?: string;
}

export interface ResolvedSetup {
  slug: string;
  players: number;
  expansions: string[];
  seed: number;
  steps: ResolvedSetupStep[];
  /** Modules tirés, dans l'ordre (pour n'afficher que leurs règles) */
  modules: string[];
}

export interface ScoreCategory {
  id: string;
  label: string;
  /** Points = valeur saisie × multiplier (1 par défaut) */
  multiplier?: number;
  /** Ou un barème : valeur saisie → points (ex. séries) */
  table?: Record<string, number>;
  hint?: string;
  expansion?: string;
}

export interface ScoreDef {
  categories: ScoreCategory[];
  /** Id de catégorie servant à départager, dans l'ordre */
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
  /** Fichier markdown d'origine */
  chapter: string;
  title: string;
  level: number;
  markdown: string;
  /** Module dont vient la section (absent = règles du jeu) */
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
  /** Mélanger à nouveau quand la pioche est vide */
  reshuffle?: boolean;
}

/** Étape du déroulement d'un tour ou d'une manche (`play.yml` → `turn`). */
export interface PlayAidStep {
  id: string;
  title: string;
  /** Markdown */
  text: string;
  when?: Condition;
}

/** Action disponible pendant la partie (`play.yml` → `actions`). */
export interface PlayAction {
  id: string;
  title: string;
  /** Markdown */
  text: string;
  /** Petite étiquette affichée à côté du titre, ex. « Action principale », « Action gratuite » */
  tag?: string;
  when?: Condition;
}

/** Aides de jeu affichées pendant une partie (`play.yml`). */
export interface PlayAidDef {
  /** Nombre de manches (absent = pas de limite) */
  rounds?: number;
  /** Le premier joueur passe au joueur suivant à chaque nouvelle manche */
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
  /** Langue des règles renvoyées (rules/<langue>/ si présent, sinon langue d'origine) */
  rulesLocale: Locale;
}
