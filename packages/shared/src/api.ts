import type { Complexity } from './facts.js';
import type { BggLink, LibraryItem } from './library.js';

/** Random picker filters; an absent field means "no filter" */
export interface PickCriteria {
  players?: number;
  /** Minimum playing time (minutes) */
  minTime?: number;
  /** Maximum playing time (minutes) */
  maxTime?: number;
  /** Complexity bounds (light < medium < hard) */
  minWeight?: Complexity;
  maxWeight?: Complexity;
  /** Tag id of the app vocabulary */
  tag?: string;
  /** BGG board game mechanic id */
  mechanicId?: number;
}

/** Values offered by the picker's advanced filters, taken from the games of a library */
export interface PickOptions {
  /** Tag ids */
  tags: string[];
  mechanics: BggLink[];
}

export interface PickRequest extends PickCriteria {
  username: string;
  count?: number;
}

export interface PickResult {
  candidates: number;
  picks: LibraryItem[];
}

export interface SetupRequest {
  players: number;
  expansions?: string[];
  seed?: number;
  /**
   * Choix imposés par les joueurs, par id d'étape : un id d'élément par emplacement à tirer
   * (dans l'ordre des joueurs pour un tirage `perPlayer`). `null` ou absent = tiré au hasard.
   */
  choices?: Record<string, (string | null)[]>;
}

export interface ScoreRequest {
  players: { name: string; values: Record<string, number> }[];
  expansions?: string[];
}

export interface PlayerScore {
  name: string;
  breakdown: Record<string, number>;
  total: number;
  rank: number;
}

export interface ScoreResult {
  players: PlayerScore[];
}

export interface RuleSearchHit {
  id: string;
  title: string;
  chapter: string;
  /** Module dont vient la section (absent = règles du jeu) */
  module?: string;
  snippet: string;
  score: number;
}

