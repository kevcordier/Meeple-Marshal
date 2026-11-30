export type LibraryItemKind = 'game' | 'expansion';
export type LibrarySource = 'bgg' | 'manual';

export interface LibraryItem {
  /** Absent pour un jeu du catalogue ajouté à la main sans id BGG */
  bggId?: number;
  kind: LibraryItemKind;
  source: LibrarySource;
  name: string;
  year?: number;
  minPlayers?: number;
  maxPlayers?: number;
  /** Minutes */
  playingTime?: number;
  thumbnail?: string;
  /** Slug du dossier games/ correspondant, si le jeu est pris en charge par l'app */
  slug?: string;
}

/** Sélection faite à la main dans l'app, en plus de BGG */
export interface ManualSelection {
  games: string[];
  /** slug du jeu → ids d'extensions (voir game.yml) */
  expansions: Record<string, string[]>;
}

export interface Library {
  username: string;
  syncedAt?: string;
  items: LibraryItem[];
  /** slug du jeu → ids d'extensions possédées (BGG + sélection manuelle) */
  ownedExpansions: Record<string, string[]>;
}
