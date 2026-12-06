import type {
	Account,
	AccountUpdate,
	AutomaDeck,
	BggImport,
	GameDetail,
	GameRelationRequest,
	GameSummary,
	GameStats,
	Library,
	LibraryItem,
	PickOptions,
	PickRequest,
	Play,
	PlayRequest,
	RelatedGame,
	PickResult,
	PopularityPeriod,
	PopularityScores,
	ResolvedSetup,
	RuleSearchHit,
	ScoreRequest,
	ScoreResult,
	SetupRequest
} from '@meeple-marshal/shared';
import { browser } from '$app/env';
import { untrack } from 'svelte';
import { i18n } from './i18n/index.svelte.ts';
import { loading } from './loading.svelte.ts';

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
	// Server side, handleFetch (hooks.server.ts) sets the language of the request
	if (browser) {
		headers['accept-language'] = i18n.locale;
		// untrack: `count++` reads the counter, so an $effect calling the API would rerun on every count change (loop)
		untrack(() => loading.count++);
	}
	let res: Response;
	try {
		res = await f(`/api${path}`, {
			method: init?.method ?? 'GET',
			headers,
			body: init?.body !== undefined ? JSON.stringify(init.body) : undefined
		});
	} finally {
		if (browser) loading.count--;
	}
	if (!res.ok) {
		const err = await res.json().catch(() => ({}));
		throw new ApiError(res.status, err.message ?? i18n.t('errors.http', { status: res.status }));
	}
	if (res.status === 204) return undefined as T;
	return res.json() as Promise<T>;
}

const u = encodeURIComponent;
/** { a: x, b: y } → "a:x,b:y" (automa deck query values) */
const pairs = (o: Record<string, string | number>) => Object.entries(o).map(([k, v]) => `${k}:${v}`).join(',');

export const api = (f: Fetch = fetch) => ({
	/** The signed-in account (401 when signed out) */
	me: () => call<Account>(f, '/me'),
	updateMe: (body: AccountUpdate) => call<Account>(f, '/me', { method: 'PATCH', body }),
	deleteMe: () => call<void>(f, '/me', { method: 'DELETE' }),
	/** Emails a sign-in link; `next`: page to open once signed in */
	requestLoginLink: (email: string, next?: string) =>
		call<void>(f, '/auth/link', { method: 'POST', body: { email, next } }),
	/** Exchanges the token of a sign-in link for a session (httpOnly cookie) */
	verifyLogin: (token: string) => call<Account>(f, '/auth/verify', { method: 'POST', body: { token } }),
	logout: () => call<void>(f, '/auth/logout', { method: 'POST' }),
	games: () => call<GameSummary[]>(f, '/games'),
	game: (slug: string) => call<GameDetail>(f, `/games/${u(slug)}`),
	/** Relates the game `id` to another game (admins only); returns the game's relations */
	addRelation: (id: string, body: GameRelationRequest) =>
		call<RelatedGame[]>(f, `/games/${u(id)}/relations`, { method: 'POST', body }),
	/** `modules`: limits to the rules of the game + those of these modules (absent = all) */
	searchRules: (slug: string, q: string, modules?: string[]) =>
		call<RuleSearchHit[]>(
			f,
			`/games/${u(slug)}/rules/search?q=${u(q)}${modules ? `&modules=${u(modules.join(','))}` : ''}`
		),
	setup: (slug: string, body: SetupRequest) =>
		call<ResolvedSetup>(f, `/games/${u(slug)}/setup`, { method: 'POST', body }),
	score: (slug: string, body: ScoreRequest) =>
		call<ScoreResult>(f, `/games/${u(slug)}/score`, { method: 'POST', body }),
	/**
	 * `module`: the automa a module (scenario) brings instead of the game's own. `hard`: card ids to deal in their hard
	 * version (same level as a previous deal), else `level` random ones. `players`: player count the cards' `when` is
	 * checked against (the API defaults to 1).
	 */
	automa: (
		slug: string,
		expansions: string[],
		o: {
			seed?: number;
			module?: string;
			/** card id → variant id, as returned by a previous deal */
			variants?: Record<string, string>;
			/** variant id → how many random cards */
			counts?: Record<string, number>;
			players?: number;
		} = {}
	) =>
		call<AutomaDeck>(
			f,
			`/games/${u(slug)}/automa/deck?expansions=${u(expansions.join(','))}${o.seed !== undefined ? `&seed=${o.seed}` : ''}${o.module ? `&module=${u(o.module)}` : ''}${o.variants ? `&variants=${u(pairs(o.variants))}` : ''}${o.counts ? `&counts=${u(pairs(o.counts))}` : ''}${o.players !== undefined ? `&players=${o.players}` : ''}`
		),
	/** Every game known from BGG that the app does not support (imported or synced by any user) */
	bggGames: () => call<LibraryItem[]>(f, '/bgg/items'),
	/** A game or an expansion known from BGG, supported by the app or not */
	/** A game known from BGG, by game id (`LibraryItem.id`) or BGG id */
	bggItem: (id: string | number) => call<LibraryItem>(f, `/bgg/items/${u(String(id))}`),
	/** Starts the import of a BGG game into the app; follow it with `bggImport` */
	startBggImport: (bggId: number) => call<BggImport>(f, '/bgg/imports', { method: 'POST', body: { bggId } }),
	bggImport: (id: string) => call<BggImport>(f, `/bgg/imports/${u(id)}`),
	library: (username: string) => call<Library>(f, `/library/${u(username)}`),
	syncBgg: (username: string) => call<Library>(f, `/library/${u(username)}/sync`, { method: 'POST' }),
	setOwned: (username: string, slug: string, owned: boolean, expansions?: string[]) =>
		call<Library>(f, `/library/${u(username)}/games/${u(slug)}`, {
			method: 'PUT',
			body: { owned, expansions }
		}),
	/** Marks a game (`LibraryItem.id`, owned or not) as a favourite, or unmarks it */
	setFavorite: (username: string, id: string, favorite: boolean) =>
		call<Library>(f, `/library/${u(username)}/favorites/${u(id)}`, { method: 'PUT', body: { favorite } }),
	pick: (body: PickRequest) => call<PickResult>(f, '/picker', { method: 'POST', body }),
	/** Families and mechanics found in a library's games (advanced picker filters) */
	pickOptions: (username: string) => call<PickOptions>(f, `/picker/options/${u(username)}`),
	plays: (username: string, opts: { game?: string; limit?: number } = {}) => {
		const q = new URLSearchParams();
		if (opts.game) q.set('game', opts.game);
		if (opts.limit) q.set('limit', String(opts.limit));
		return call<Play[]>(f, `/plays/${u(username)}${q.size ? `?${q}` : ''}`);
	},
	playStats: (username: string, game?: string) =>
		call<GameStats[]>(f, `/plays/${u(username)}/stats${game ? `?game=${u(game)}` : ''}`),
	/** Human player names of the owner's plays, most recent first */
	playerNames: (username: string) => call<string[]>(f, `/plays/${u(username)}/players`),
	addPlay: (username: string, body: PlayRequest) =>
		call<Play>(f, `/plays/${u(username)}`, { method: 'POST', body }),
	deletePlay: (username: string, id: string) =>
		call<void>(f, `/plays/${u(username)}/${u(id)}`, { method: 'DELETE' }),
	/** Popularity scores of the games over a rolling window (games with at least one event) */
	popularity: (period: PopularityPeriod) => call<PopularityScores>(f, `/popularity?period=${u(period)}`),
	/** Counts an opening of a game page in its popularity */
	trackView: (id: string) => call<void>(f, `/games/${u(id)}/view`, { method: 'POST' })
});
