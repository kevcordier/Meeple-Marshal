import type { Handle, HandleFetch } from '@sveltejs/kit/hooks';
import { isLocale, negotiateLocale } from '@ubc/shared';
import { LOCALE_COOKIE } from '#lib/i18n/cookie.ts';

const apiUrl = process.env.API_URL ?? 'http://localhost:3000';

/** Langue : choix mémorisé (cookie), sinon celle du navigateur (Accept-Language), sinon anglais. */
export const handle: Handle = async ({ event, resolve }) => {
	const saved = event.cookies.get(LOCALE_COOKIE);
	const locale = isLocale(saved) ? saved : negotiateLocale(event.request.headers.get('accept-language'));
	event.locals.locale = locale;
	return resolve(event, { transformPageChunk: ({ html }) => html.replace('%lang%', locale) });
};

/** Côté serveur, les fetch('/api/…') des load partent directement vers l'API NestJS, dans la langue de la page. */
export const handleFetch: HandleFetch = async ({ event, request, fetch }) => {
	const url = new URL(request.url);
	if (url.origin === event.url.origin && url.pathname.startsWith('/api/')) {
		const proxied = new Request(apiUrl + url.pathname + url.search, request);
		proxied.headers.set('accept-language', event.locals.locale);
		return fetch(proxied);
	}
	return fetch(request);
};
