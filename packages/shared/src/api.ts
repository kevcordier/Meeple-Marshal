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
  /** Tag ids of the app vocabulary: the game must have all of them */
  tags?: string[];
  /** BGG board game mechanic ids: the game must have all of them */
  mechanicIds?: number[];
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
   * Choices set by the players, by step id: one item id per slot to draw
   * (in player order for a `perPlayer` draw). `null` or absent = drawn at random.
   */
  choices?: Record<string, (string | null)[]>;
  /** Items each player takes on a step with `maxPerPlayer`, by step id (kept between `perPlayer` and `maxPerPlayer`) */
  counts?: Record<string, number[]>;
  /** Setup filters, by filter id: option ids kept for random draws. Empty or absent = no filtering. */
  filters?: Record<string, string[]>;
  /** Wanted total difficulty (bounds included); the random parts are redrawn until it fits */
  difficulty?: { min?: number; max?: number };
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
  /** Module the section comes from (absent = rules of the game) */
  module?: string;
  snippet: string;
  score: number;
}

