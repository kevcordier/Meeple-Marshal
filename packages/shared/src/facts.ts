/** Game facts helpers shared by the API (validation) and the web (display). */

/** Release date as written in `game.yml`: "YYYY", "YYYY-MM" or "YYYY-MM-DD". */
export interface ReleaseDate {
  year: number;
  month?: number;
  day?: number;
}

const RELEASED = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/;

/** Parses a release date; `undefined` when the format or the calendar date is invalid (e.g. 2020-02-30). */
export function parseReleased(value: string): ReleaseDate | undefined {
  const m = RELEASED.exec(value);
  if (!m) return undefined;
  const [year, month, day] = [m[1], m[2], m[3]].map((x) => (x === undefined ? undefined : Number(x)));
  if (month !== undefined && (month < 1 || month > 12)) return undefined;
  if (day !== undefined) {
    const d = new Date(Date.UTC(year!, month! - 1, day));
    if (d.getUTCMonth() !== month! - 1 || d.getUTCDate() !== day) return undefined;
  }
  return { year: year!, month, day };
}

/**
 * Formats a release date in a UI locale: year only → "2020", year-month → "October 2020",
 * full date → "1 October 2020" (wording and order follow the locale). Invalid input is returned as is.
 */
export function formatReleased(value: string, locale: string): string {
  const r = parseReleased(value);
  if (!r) return value;
  if (r.month === undefined) return String(r.year);
  const date = new Date(Date.UTC(r.year, r.month - 1, r.day ?? 1));
  const options: Intl.DateTimeFormatOptions =
    r.day === undefined ? { year: 'numeric', month: 'long', timeZone: 'UTC' } : { dateStyle: 'long', timeZone: 'UTC' };
  return new Intl.DateTimeFormat(locale, options).format(date);
}

/** Complexity levels of a game (`complexity:` in `game.yml`), from the lightest to the heaviest. */
export const COMPLEXITIES = ['light', 'medium', 'hard'] as const;
export type Complexity = (typeof COMPLEXITIES)[number];

/**
 * Complexity level of a BoardGameGeek average weight (1–5), with the rule of thumb of `games/README.md`:
 * below 2 → light, 2 to 3.5 → medium, above 3.5 → hard. `undefined` when there is no weight (nobody voted).
 */
export function complexityFromWeight(weight: number | undefined): Complexity | undefined {
  if (!weight || !Number.isFinite(weight) || weight <= 0) return undefined;
  if (weight < 2) return 'light';
  return weight <= 3.5 ? 'medium' : 'hard';
}

/** Order of a complexity level, from 0 (light) to 2 (hard) */
export const complexityRank = (c: Complexity): number => COMPLEXITIES.indexOf(c);

/**
 * Tag vocabulary of the app (`tags:` in `game.yml`, translated by the web i18n files under `tags.<id>`).
 * Ids outside the vocabulary still work in game files (shown humanized).
 */
export const TAGS = [
  'worker-placement', 'deck-building', 'engine-building', 'area-control', 'set-collection', 'tile-placement',
  'cooperative', 'solo', 'drafting', 'dice', 'exploration', 'adventure', 'economic', 'card-game', 'family', 'party',
  'strategy', 'abstract', 'fantasy', 'sci-fi', 'historical', 'puzzle', 'push-your-luck', 'hand-management',
  'resource-management', 'route-building', 'legacy', 'campaign', 'deduction', 'bluffing', 'hidden-roles',
  'negotiation', 'trading', 'trick-taking', 'roll-and-write', 'real-time', 'wargame', 'mythology', 'horror', 'animals',
  'racing', 'dexterity',
] as const;

/** BoardGameGeek page of a game or an expansion from its BGG id. */
export function bggUrl(bggId: number): string {
  return `https://boardgamegeek.com/boardgame/${bggId}`;
}

/**
 * BGG id typed by a user: a bare id ("230802") or the URL of a BGG game or expansion page
 * ("https://boardgamegeek.com/boardgame/230802/azul"). Undefined when no positive id is found.
 */
export function parseBggId(input: string): number | undefined {
  const text = input.trim();
  const match = /^\d+$/.test(text) ? text : /boardgame(?:expansion)?\/(\d+)/i.exec(text)?.[1];
  const id = match ? Number(match) : NaN;
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

/** Fallback label of a tag id missing from the UI vocabulary: "push-your-luck" → "Push your luck". */
export function humanizeTag(id: string): string {
  const words = id.split('-').filter(Boolean).join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}
