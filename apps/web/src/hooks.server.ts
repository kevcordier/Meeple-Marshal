import type { Handle, HandleFetch } from '@sveltejs/kit/hooks';
import { isLocale, negotiateLocale, type Locale } from '@meeple-marshal/shared';
import { LOCALE_COOKIE } from '#lib/i18n/cookie.ts';
import { alternates, LANG_PARAM, localeUrl } from '#lib/seo.ts';
import de from '#lib/i18n/de.ts';
import en from '#lib/i18n/en.ts';
import es from '#lib/i18n/es.ts';
import fr from '#lib/i18n/fr.ts';

const dictionaries = { en, fr, de, es };
const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/**
 * Pages rendered in the browser only (`ssr = false`, like the home page) send no <svelte:head>: give crawlers the
 * app's title, description and language links anyway. The root layout removes them once mounted (it renders its own),
 * except the <title>: document.title writes into it.
 */
function fallbackHead(html: string, locale: Locale, url: URL): string {
	if (html.includes('<title>') || !html.includes('</head>')) return html;
	const m = dictionaries[locale];
	const head =
		`<title data-fallback-head>${attr(`${m['app.title']} · ${m['app.tagline']}`)}</title>` +
		`<meta data-fallback-head name="description" content="${attr(m['app.description'])}">` +
		`<link data-fallback-head rel="canonical" href="${attr(localeUrl(url.origin, url.pathname, locale))}">` +
		alternates(url.origin, url.pathname)
			.map((a) => `<link data-fallback-head rel="alternate" hreflang="${a.hreflang}" href="${attr(a.href)}">`)
			.join('');
	return html.replace('</head>', `${head}</head>`);
}

const apiUrl = process.env.API_URL ?? 'http://localhost:3310';

/**
 * Language: the URL's (`?lang=`, one indexable URL per language, then saved like a choice), else the saved choice
 * (cookie), else the browser's (Accept-Language), else English.
 */
export const handle: Handle = async ({ event, resolve }) => {
	const asked = event.url.searchParams.get(LANG_PARAM);
	const saved = event.cookies.get(LOCALE_COOKIE);
	let locale: Locale;
	if (isLocale(asked)) {
		locale = asked;
		// Same cookie the language selector writes (document.cookie): not httpOnly
		if (asked !== saved)
			event.cookies.set(LOCALE_COOKIE, asked, { path: '/', maxAge: 31536000, sameSite: 'lax', httpOnly: false });
	} else locale = isLocale(saved) ? saved : negotiateLocale(event.request.headers.get('accept-language'));
	event.locals.locale = locale;
	return resolve(event, {
		transformPageChunk: ({ html }) => fallbackHead(html.replace('%lang%', locale), locale, event.url)
	});
};

/** Server side, the fetch('/api/…') of the loads go straight to the NestJS API, in the language of the page. */
export const handleFetch: HandleFetch = async ({ event, request, fetch }) => {
	const url = new URL(request.url);
	if (url.origin === event.url.origin && url.pathname.startsWith('/api/')) {
		const proxied = new Request(apiUrl + url.pathname + url.search, request);
		proxied.headers.set('accept-language', event.locals.locale);
		return fetch(proxied);
	}
	return fetch(request);
};
