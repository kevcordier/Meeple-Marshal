/** Rolling windows of the popularity score: last 7 days, last 30 days, all time */
export const POPULARITY_PERIODS = ['week', 'month', 'all'] as const;
export type PopularityPeriod = (typeof POPULARITY_PERIODS)[number];

/** Length in days of the rolling windows ("all" has no start) */
export const POPULARITY_WINDOW_DAYS: Record<Exclude<PopularityPeriod, 'all'>, number> = { week: 7, month: 30 };

/** Activity signals: game page opened, game added to a library, play recorded */
export const POPULARITY_EVENTS = ['view', 'library', 'play'] as const;
export type PopularityEvent = (typeof POPULARITY_EVENTS)[number];

/** Weight of each signal in the score */
export const POPULARITY_WEIGHTS: Record<PopularityEvent, number> = { play: 5, library: 3, view: 1 };

/** Event counts of a game over a period */
export type PopularityCounts = Partial<Record<PopularityEvent, number>>;

/** Weighted popularity score of a game: sum of its event counts times their weight */
export function popularityScore(counts: PopularityCounts): number {
  return POPULARITY_EVENTS.reduce((sum, kind) => sum + (counts[kind] ?? 0) * POPULARITY_WEIGHTS[kind], 0);
}

export interface PopularityEntry {
  /** Game id (slug) */
  id: string;
  score: number;
  views: number;
  libraryAdds: number;
  plays: number;
}

export interface PopularityScores {
  period: PopularityPeriod;
  /** Start of the window (ISO date), absent for "all" */
  since?: string;
  /** Games with at least one event, highest score first */
  entries: PopularityEntry[];
}
