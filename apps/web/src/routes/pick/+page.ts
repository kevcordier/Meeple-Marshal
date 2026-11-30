import { api } from '#lib/api.ts';
import type { PageLoad } from './$types';

export const ssr = false;

// The catalogue tells which picked games have their own cover image
export const load: PageLoad = async ({ fetch }) => ({ catalog: await api(fetch).games() });
