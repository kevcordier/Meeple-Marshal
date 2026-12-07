import type { GameSummary, LibraryItem } from '@meeple-marshal/shared';

/** One game suggested by an autocomplete (global search, game listings) */
export interface GameSuggestion {
	key: string;
	/** Game id of its `games` row (`LibraryItem.id`); absent for a game only known by its BGG id */
	id?: string;
	name: string;
	/** Game page: `/games/<id>` (see routes/games/[slug]/+layout.ts) */
	href: string;
	cover?: string;
	year?: string;
	players?: { min: number; max: number };
	expansion: boolean;
	/** The app has a `games/<slug>/` folder for it (full companion) */
	supported: boolean;
}

/** Case- and accent-insensitive form used by the searches */
export const fold = (s: string) =>
	s
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase();

/**
 * How well `name` matches the folded query `q`; lower is better: the name starts with the query (0), a word starts
 * with it (1), it appears anywhere (2), no match (-1).
 */
export function matchRank(name: string, q: string): number {
	const n = fold(name);
	if (n.startsWith(q)) return 0;
	if (n.split(/[^\p{L}\p{N}]+/u).some((w) => w.startsWith(q))) return 1;
	return n.includes(q) ? 2 : -1;
}

/** Supported games before BGG-only games, then games before expansions */
const weight = (s: GameSuggestion) => (s.supported ? 0 : 1) + (s.expansion ? 2 : 0);

/**
 * The best `max` suggestions for `query` (every one, in that order, when the query is empty). `popularity` (score by
 * game id) puts the most popular games first among equal matches.
 */
export function suggest(
	all: GameSuggestion[],
	query: string,
	locale: string,
	max = 8,
	popularity?: Map<string, number>
): GameSuggestion[] {
	const q = fold(query.trim());
	const score = (s: GameSuggestion) => (s.id && popularity?.get(s.id)) || 0;
	return all
		.map((s) => ({ s, r: q ? matchRank(s.name, q) : 0 }))
		.filter((x) => x.r >= 0)
		.sort(
			(a, b) =>
				a.r - b.r ||
				score(b.s) - score(a.s) ||
				weight(a.s) - weight(b.s) ||
				a.s.name.localeCompare(b.s.name, locale)
		)
		.slice(0, max)
		.map((x) => x.s);
}

export const catalogSuggestion = (g: GameSummary): GameSuggestion => ({
	key: `game:${g.slug}`,
	id: g.slug,
	name: g.name,
	href: `/games/${encodeURIComponent(g.slug)}`,
	cover: g.thumbnail,
	year: g.released?.slice(0, 4),
	players: g.players,
	expansion: false,
	supported: true
});

/** A game known from BGG; `undefined` when it has no id to build its page from */
export function bggSuggestion(item: LibraryItem): GameSuggestion | undefined {
	const id = item.slug ?? item.id ?? item.bggId;
	if (id === undefined) return undefined;
	const min = item.minPlayers ?? item.maxPlayers;
	return {
		key: `bgg:${item.bggId ?? id}`,
		id: item.slug ?? item.id,
		name: item.name,
		href: `/games/${encodeURIComponent(String(id))}`,
		cover: item.thumbnail,
		year: item.year ? String(item.year) : undefined,
		players: min !== undefined ? { min, max: item.maxPlayers ?? min } : undefined,
		expansion: item.kind === 'expansion',
		supported: !!item.slug
	};
}

/** The catalogue, then the BGG games that are not already in it (same slug or BGG id) */
export function allGameSuggestions(catalog: GameSummary[], bggGames: LibraryItem[]): GameSuggestion[] {
	const slugs = new Set(catalog.map((g) => g.slug));
	const bggIds = new Set(catalog.map((g) => g.bggId).filter((id) => id !== undefined));
	const others = bggGames
		.filter((i) => !(i.slug && slugs.has(i.slug)) && !(i.bggId && bggIds.has(i.bggId)))
		.map(bggSuggestion)
		.filter((s): s is GameSuggestion => !!s);
	return [...catalog.map(catalogSuggestion), ...others];
}

/** GitHub issue form (.github/ISSUE_TEMPLATE/add-game.yml), prefilled with the searched name */
export const requestGameUrl = (name: string) =>
	'https://github.com/kevcordier/Meeple-Marshal/issues/new?' +
	new URLSearchParams({ template: 'add-game.yml', title: `[Game request] ${name}`, 'game-name': name });
