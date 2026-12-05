import type { RequestHandler } from './$types';

/** Private or per-user pages stay out of search engines; the sitemap URL must be absolute (ORIGIN). */
export const GET: RequestHandler = ({ url }) =>
	new Response(
		[
			'User-agent: *',
			'Disallow: /api/',
			'Disallow: /account',
			'Disallow: /auth/',
			'Disallow: /login',
			'Disallow: /import',
			'Disallow: /history',
			'Disallow: /library',
			'Disallow: /games/*/play',
			'Disallow: /games/*/history',
			'',
			`Sitemap: ${url.origin}/sitemap.xml`,
			''
		].join('\n'),
		{ headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } }
	);
