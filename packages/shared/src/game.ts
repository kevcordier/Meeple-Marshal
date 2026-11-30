import type { FlipDeckDef } from './automa.js';
import type { Complexity } from './facts.js';
import type { Locale } from './locales.js';
import type { RoundsDef } from './rounds.js';

/** Contenu d'un dossier `games/<slug>/`, tel que renvoyé par l'API. */

export interface Range {
  min: number;
  max: number;
}

export interface Expansion {
  id: string;
  name: string;
  bggId?: number;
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
  /** How heavy the game is to learn and play */
  complexity?: Complexity;
  expansions: Expansion[];
  /** Le jeu a un fichier theme.css */
  hasTheme: boolean;
  /** The game has a cover image (`cover.webp|jpg|png`), served at `/api/games/<slug>/cover` */
  hasCover: boolean;
  /** Attribution of the cover image (e.g. "Box art © Publisher") */
  coverCredit?: string;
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
}

export interface AutomaDef {
  name: string;
  intro?: string;
  /** Card deck drawn one card at a time (empty for a flip-deck automa) */
  cards: AutomaCard[];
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
}

export interface GameDetail extends GameSummary, GameCredits {
  description?: string;
  /** Automas available, the game's own first (empty or absent = none) */
  automas?: AutomaChoice[];
  setup?: SetupDef;
  score?: ScoreDef;
  play?: PlayAidDef;
  rules: RuleSection[];
  /** Langue des règles renvoyées (rules/<langue>/ si présent, sinon langue d'origine) */
  rulesLocale: Locale;
}
