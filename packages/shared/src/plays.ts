/** Un joueur dans une partie enregistrée. */
export interface PlayPlayer {
  name: string;
  /** Total des points (absent si la partie a été notée sans score) */
  score?: number;
  /** Classement « 1, 1, 3 » ; absent sans score ni gagnant désigné */
  rank?: number;
  winner: boolean;
  /** Points par catégorie de score.yml, si la partie vient de la feuille de score */
  breakdown?: Record<string, number>;
  /** Valeurs saisies sur la feuille de score (pour la rouvrir telle quelle) */
  values?: Record<string, number>;
}

/** Partie enregistrée dans l'historique. */
export interface Play {
  id: string;
  username: string;
  slug: string;
  /** Nom du jeu dans la langue demandée (le slug si le jeu n'est plus dans games/) */
  gameName: string;
  /** ISO 8601 */
  playedAt: string;
  durationMinutes?: number;
  expansions: string[];
  /** Noms des extensions jouées, dans la langue demandée */
  expansionNames: string[];
  players: PlayPlayer[];
  notes?: string;
}

export interface PlayRequest {
  slug: string;
  /** ISO 8601, maintenant par défaut */
  playedAt?: string;
  durationMinutes?: number;
  expansions?: string[];
  /**
   * `values` : saisies de la feuille de score, l'API calcule totaux et classement.
   * Sinon `score` libre et/ou `winner` coché à la main.
   */
  players: { name: string; values?: Record<string, number>; score?: number; winner?: boolean }[];
  notes?: string;
}

export interface PlayerStats {
  name: string;
  plays: number;
  wins: number;
  bestScore?: number;
  averageScore?: number;
}

/** Statistiques d'un jeu pour un joueur de l'app. */
export interface GameStats {
  slug: string;
  gameName: string;
  plays: number;
  lastPlayedAt: string;
  /** Somme des durées renseignées */
  totalMinutes: number;
  highScore?: { name: string; score: number; playedAt: string };
  /** Triés par victoires puis nombre de parties */
  players: PlayerStats[];
}
