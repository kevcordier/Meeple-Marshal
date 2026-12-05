import { error, redirect } from '@sveltejs/kit';
import type { BaseGame } from '@meeple-marshal/shared';
import { api, ApiError } from '#lib/api.ts';
import { bggGameDetail } from '#lib/bgg-game.ts';
import { gameSeo } from '#lib/seo.ts';
import type { LayoutLoad } from './$types';

/** Pages of a game only known from BGG: its sheet, a game with the timer, and its history */
const BGG_ROUTES = new Set(['/games/[slug]', '/games/[slug]/play', '/games/[slug]/history']);

/** Pages of an expansion: its sheet only (it is played with its base game) */
const EXPANSION_ROUTES = new Set(['/games/[slug]']);

/**
 * Every game has its page at `/games/<id>`: a game with a `games/<slug>/` folder gets its full sheet, a game only
 * known from BGG (`LibraryItem.id` or BGG id) the same page filled with its BGG data, plus a basic game (players,
 * timer) and its history, without rules, setup, score sheet or automa. An expansion only has its sheet, linked to its
 * base games.
 */
export const load: LayoutLoad = async ({ fetch, params, parent, route, url }) => {
	let notFound: ApiError;
	try {
		const game = await api(fetch).game(params.slug);
		return {
			game,
			seo: gameSeo(game),
			supported: true,
			expansion: false,
			baseGames: [] as BaseGame[]
		};
	} catch (e) {
		if (!(e instanceof ApiError)) throw e;
		if (e.status !== 404) error(e.status, e.message);
		notFound = e;
	}
	// Rules, setup, score and solo need the game files
	if (!route.id || !BGG_ROUTES.has(route.id)) error(notFound.status, notFound.message);
	try {
		const item = await api(fetch).bggItem(params.slug);
		// A supported game reached by its BGG id: its page is the one of its folder; a BGG-only game reached by its BGG
		// id: its page is the one of its game id, the key of its game in progress and of its plays
		const canonical = item.slug ?? item.id;
		if (canonical && canonical !== params.slug) {
			const rest = url.pathname.slice(`/games/${encodeURIComponent(params.slug)}`.length);
			redirect(308, `/games/${encodeURIComponent(canonical)}${rest}${url.search}`);
		}
		const expansion = item.kind === 'expansion';
		if (expansion && !EXPANSION_ROUTES.has(route.id)) error(notFound.status, notFound.message);
		const { locale } = await parent();
		const game = bggGameDetail(item, params.slug, locale);
		return {
			game,
			seo: gameSeo(game),
			supported: false,
			expansion,
			baseGames: item.baseGames ?? []
		};
	} catch (e) {
		if (e instanceof ApiError) error(notFound.status, notFound.message);
		throw e;
	}
};
