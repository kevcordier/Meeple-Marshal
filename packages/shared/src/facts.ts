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

/** BoardGameGeek page of a game or an expansion from its BGG id. */
export function bggUrl(bggId: number): string {
  return `https://boardgamegeek.com/boardgame/${bggId}`;
}

/** Fallback label of a tag id missing from the UI vocabulary: "push-your-luck" → "Push your luck". */
export function humanizeTag(id: string): string {
  const words = id.split('-').filter(Boolean).join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}
