/** Langues prises en charge par l'app (interface et contenu des jeux). */
export const LOCALES = ['en', 'fr', 'de', 'es'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';

/** Nom de chaque langue dans sa propre langue, pour le sélecteur. */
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
 * Choisit la langue à partir d'une valeur explicite (« en », « de-CH »…) ou d'un en-tête
 * Accept-Language (« de-DE,de;q=0.9,en;q=0.8 »). Renvoie `fallback` si rien ne correspond.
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
