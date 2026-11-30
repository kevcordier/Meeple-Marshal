import type {
	FlipDeckDef,
	GameDetail,
	GameSummary,
	GameStats,
	Library,
	PickRequest,
	Play,
	PlayRequest,
	PickResult,
	ResolvedSetup,
	RuleSearchHit,
	ScoreRequest,
	ScoreResult,
	SetupRequest
} from '@ubc/shared';
import { browser } from '$app/env';
import { i18n } from './i18n/index.svelte.ts';

type Fetch = typeof fetch;

export class ApiError extends Error {
	constructor(
		readonly status: number,
		message: string
	) {
		super(message);
	}
}

async function call<T>(f: Fetch, path: string, init?: { method?: string; body?: unknown }): Promise<T> {
	const headers: Record<string, string> = {};
	if (init?.body !== undefined) headers['content-type'] = 'application/json';
	// Côté serveur, c'est handleFetch (hooks.server.ts) qui fixe la langue de la requête
	if (browser) headers['accept-language'] = i18n.locale;
	const res = await f(`/api${path}`, {
		method: init?.method ?? 'GET',
		headers,
		body: init?.body !== undefined ? JSON.stringify(init.body) : undefined
	});
	if (!res.ok) {
		const err = await res.json().catch(() => ({}));
		throw new ApiError(res.status, err.message ?? i18n.t('errors.http', { status: res.status }));
	}
	if (res.status === 204) return undefined as T;
	return res.json() as Promise<T>;
}

const u = encodeURIComponent;

/** URL of a game's cover image (only meaningful when `GameSummary.hasCover` is true). */
export const coverUrl = (slug: string) => `/api/games/${u(slug)}/cover`;

export const api = (f: Fetch = fetch) => ({
	games: () => call<GameSummary[]>(f, '/games'),
	game: (slug: string) => call<GameDetail>(f, `/games/${u(slug)}`),
	/** `modules` : limite aux règles du jeu + celles de ces modules (absent = tous) */
	searchRules: (slug: string, q: string, modules?: string[]) =>
		call<RuleSearchHit[]>(
			f,
			`/games/${u(slug)}/rules/search?q=${u(q)}${modules ? `&modules=${u(modules.join(','))}` : ''}`
		),
	setup: (slug: string, body: SetupRequest) =>
		call<ResolvedSetup>(f, `/games/${u(slug)}/setup`, { method: 'POST', body }),
	score: (slug: string, body: ScoreRequest) =>
		call<ScoreResult>(f, `/games/${u(slug)}/score`, { method: 'POST', body }),
	/** `module`: the automa a module (scenario) brings instead of the game's own */
	automa: (slug: string, expansions: string[], seed?: number, module?: string) =>
		call<{
			name: string;
			intro?: string;
			reshuffle: boolean;
			seed: number;
			cards: { id: string; title: string; text: string }[];
			flipDeck?: FlipDeckDef;
		}>(
			f,
			`/games/${u(slug)}/automa/deck?expansions=${u(expansions.join(','))}${seed !== undefined ? `&seed=${seed}` : ''}${module ? `&module=${u(module)}` : ''}`
		),
	library: (username: string) => call<Library>(f, `/library/${u(username)}`),
	syncBgg: (username: string) => call<Library>(f, `/library/${u(username)}/sync`, { method: 'POST' }),
	setOwned: (username: string, slug: string, owned: boolean, expansions?: string[]) =>
		call<Library>(f, `/library/${u(username)}/games/${u(slug)}`, {
			method: 'PUT',
			body: { owned, expansions }
		}),
	pick: (body: PickRequest) => call<PickResult>(f, '/picker', { method: 'POST', body }),
	plays: (username: string, opts: { game?: string; limit?: number } = {}) => {
		const q = new URLSearchParams();
		if (opts.game) q.set('game', opts.game);
		if (opts.limit) q.set('limit', String(opts.limit));
		return call<Play[]>(f, `/plays/${u(username)}${q.size ? `?${q}` : ''}`);
	},
	playStats: (username: string, game?: string) =>
		call<GameStats[]>(f, `/plays/${u(username)}/stats${game ? `?game=${u(game)}` : ''}`),
	addPlay: (username: string, body: PlayRequest) =>
		call<Play>(f, `/plays/${u(username)}`, { method: 'POST', body }),
	deletePlay: (username: string, id: string) =>
		call<void>(f, `/plays/${u(username)}/${u(id)}`, { method: 'DELETE' })
});
