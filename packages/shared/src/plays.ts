/** A player in a recorded play. */
export interface PlayPlayer {
  name: string;
  /** Total points (absent when the play was recorded without score) */
  score?: number;
  /** "1, 1, 3" ranking; absent without score or picked winner */
  rank?: number;
  winner: boolean;
  /** Automa seat: the stats group every bot in one entry */
  bot?: boolean;
  /** Points per score.yml category, when the play comes from the score sheet */
  breakdown?: Record<string, number>;
  /** Values entered on the score sheet (to open it again as it was) */
  values?: Record<string, number>;
}

/** A play recorded in the history. */
export interface Play {
  id: string;
  username: string;
  slug: string;
  /** Game name in the requested language (the slug when the game is no longer in games/) */
  gameName: string;
  /** ISO 8601 */
  playedAt: string;
  durationMinutes?: number;
  expansions: string[];
  /** Names of the expansions played, in the requested language */
  expansionNames: string[];
  players: PlayPlayer[];
  notes?: string;
}

export interface PlayRequest {
  slug: string;
  /** ISO 8601, now by default */
  playedAt?: string;
  durationMinutes?: number;
  expansions?: string[];
  /**
   * `values`: entries of the score sheet, the API computes totals and ranking.
   * Else a free `score` and/or `winner` ticked by hand.
   */
  players: { name: string; values?: Record<string, number>; score?: number; winner?: boolean; bot?: boolean }[];
  notes?: string;
}

export interface PlayerStats {
  name: string;
  /** The single entry of all the bots (automa seats): `name` is the last bot name, the web shows a label */
  bot?: boolean;
  plays: number;
  wins: number;
  bestScore?: number;
  averageScore?: number;
}

/** Statistics of a game for an app user. */
export interface GameStats {
  slug: string;
  gameName: string;
  plays: number;
  lastPlayedAt: string;
  /** Sum of the durations entered */
  totalMinutes: number;
  highScore?: { name: string; score: number; playedAt: string; bot?: boolean };
  /** Sorted by wins, then number of plays */
  players: PlayerStats[];
}
