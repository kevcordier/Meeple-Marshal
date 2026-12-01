import { api } from '#lib/api.ts';
import type { PageLoad } from './$types';

// Ownership marks depend on the username stored in the browser
export const ssr = false;

export const load: PageLoad = async ({ fetch }) => ({ catalog: await api(fetch).games() });
