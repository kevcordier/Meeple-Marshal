import { api } from '#lib/api.ts';
import type { PageLoad } from './$types';

// Ownership marks depend on the username stored in the browser
export const ssr = false;

export const load: PageLoad = async ({ fetch }) => {
	const [catalog, bggGames] = await Promise.all([api(fetch).games(), api(fetch).bggGames()]);
	return { catalog, bggGames };
};
