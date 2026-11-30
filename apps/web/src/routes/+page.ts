import { api } from '#lib/api.ts';
import type { PageLoad } from './$types';

// La bibliothèque dépend du pseudo stocké dans le navigateur
export const ssr = false;

export const load: PageLoad = async ({ fetch }) => ({ catalog: await api(fetch).games() });
