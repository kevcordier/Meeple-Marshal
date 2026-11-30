import type { LibraryItem } from './library.js';

export interface PickRequest {
  username: string;
  players: number;
  /** Minutes disponibles */
  maxDuration?: number;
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

