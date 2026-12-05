import { LOCALES, type GameDetail, type Locale } from '@meeple-marshal/shared';

/** Query parameter that picks the language of a page (one indexable URL per language, read by hooks.server.ts) */
export const LANG_PARAM = 'lang';

/** Open Graph wants a territory */
export const OG_LOCALES: Record<Locale, string> = { en: 'en_US', fr: 'fr_FR', de: 'de_DE', es: 'es_ES' };

/** URL of a page in a language; query strings (filters, search) never make another page */
export const localeUrl = (origin: string, pathname: string, locale: Locale) =>
	`${origin}${pathname}?${LANG_PARAM}=${locale}`;

/** hreflang alternates of a page: one per language, and the bare URL (negotiated language) as x-default */
export const alternates = (origin: string, pathname: string) => [
	...LOCALES.map((l) => ({ hreflang: l as string, href: localeUrl(origin, pathname, l) })),
	{ hreflang: 'x-default', href: origin + pathname }
];

/** Search-engine data of a game sheet: description cut at a word near 160 characters (snippet length) */
export function gameSeo(game: GameDetail): App.PageData['seo'] {
	const text = game.description?.replace(/\s+/g, ' ').trim();
	const description = text && text.length > 160 ? `${text.slice(0, 157).replace(/\s+\S*$/, '')}…` : text;
	return { title: `${game.name} · Meeple Marshal`, description, image: game.thumbnail };
}
