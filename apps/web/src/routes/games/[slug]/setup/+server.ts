import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/** The setup is now a step of the game page: keep old links working */
export const GET: RequestHandler = ({ params, url }) => redirect(308, `/games/${params.slug}/play${url.search}`);
