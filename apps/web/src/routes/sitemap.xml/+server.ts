import { LOCALES } from '@meeple-marshal/shared';
import { api } from '#lib/api.ts';
import { localeUrl } from '#lib/seo.ts';
import type { RequestHandler } from './$types';

const xmlEscape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Home + the sheet of every game (supported ones and those only known from BGG), in every language. */
export const GET: RequestHandler = async ({ fetch, url }) => {
	const [catalog, bggGames] = await Promise.all([api(fetch).games(), api(fetch).bggGames()]);
	const ids = new Set([...catalog.map((g) => g.slug), ...bggGames.flatMap((g) => (g.id ? [g.id] : []))]);
	const urls = ['/', ...[...ids].map((id) => `/games/${encodeURIComponent(id)}`)];
	const body =
		'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
		urls
			.flatMap((path) => LOCALES.map((l) => `<url><loc>${xmlEscape(localeUrl(url.origin, path, l))}</loc></url>`))
			.join('\n') +
		'\n</urlset>\n';
	return new Response(body, {
		headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' }
	});
};
