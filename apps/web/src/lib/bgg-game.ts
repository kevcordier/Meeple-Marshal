import { bggUrl, type GameDetail, type LibraryItem, type Locale } from '@meeple-marshal/shared';

/**
 * Detail page data of a game known from BGG but without a `games/<slug>/` folder: its BGG data shaped as a
 * `GameDetail`, so it uses the same page as the supported games (no rules, setup, score sheet or automa).
 */
export function bggGameDetail(item: LibraryItem, slug: string, locale: Locale): GameDetail {
	const minPlayers = item.minPlayers ?? item.maxPlayers ?? 1;
	const minTime = item.minPlayTime ?? item.playingTime ?? item.maxPlayTime ?? 0;
	return {
		slug,
		name: item.name,
		bggId: item.bggId,
		description: item.bgg?.description,
		players: { min: minPlayers, max: item.maxPlayers ?? minPlayers },
		duration: { min: minTime, max: item.maxPlayTime ?? item.playingTime ?? minTime },
		age: item.age,
		solo: item.solo ?? minPlayers === 1,
		hasAutoma: false,
		features: [],
		bggUrl: item.bggId ? bggUrl(item.bggId) : undefined,
		bggRank: item.rank,
		complexity: item.weight,
		expansions: item.expansions ?? [],
		relations: item.relations ?? [],
		hasTheme: false,
		thumbnail: item.thumbnail,
		released: item.year ? String(item.year) : undefined,
		tags: item.tags ?? [],
		locale,
		locales: [locale],
		designers: item.bgg?.designers ?? [],
		developers: [],
		artists: item.bgg?.artists ?? [],
		publishers: item.bgg?.publishers ?? [],
		rules: [],
		rulesLocale: locale
	};
}
