/** Languages the app supports (interface and game content). */
export const LOCALES = ['en', 'fr', 'de', 'es'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';

/** Name of each language in its own language, for the selector. */
export const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  fr: 'Français',
  de: 'Deutsch',
  es: 'Español',
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/**
 * Picks the language from an explicit value ("en", "de-CH"…) or from an Accept-Language
 * header ("de-DE,de;q=0.9,en;q=0.8"). Returns `fallback` when nothing matches.
 */
export function negotiateLocale(input: string | null | undefined, fallback: Locale = DEFAULT_LOCALE): Locale {
  if (!input) return fallback;
  const candidates = input
    .split(',')
    .map((part, i) => {
      const [tag, ...params] = part.trim().split(';');
      const q = params.map((p) => /^\s*q=([\d.]+)/.exec(p)?.[1]).find(Boolean);
      return { lang: tag.trim().toLowerCase().split('-')[0], q: q ? Number(q) : 1, i };
    })
    .filter((c) => c.lang && c.q > 0)
    .sort((a, b) => b.q - a.q || a.i - b.i);
  return candidates.map((c) => c.lang).find(isLocale) ?? fallback;
}
