/**
 * Player colours: a generic palette of the usual board game pawn colours. Several players may share a
 * colour (teams). Labels are translated with the `color.<id>` i18n keys.
 */
export const PLAYER_COLORS = [
	{ id: 'red', value: '#a62925', contrast: '#ffffff' },
	{ id: 'blue', value: '#2457a4', contrast: '#ffffff' },
	{ id: 'green', value: '#1e6531', contrast: '#ffffff' },
	{ id: 'yellow', value: '#f2c230', contrast: '#1f1d1a' },
	{ id: 'purple', value: '#6c3db5', contrast: '#ffffff' },
	{ id: 'orange', value: '#ef9243', contrast: '#1f1d1a' },
	{ id: 'black', value: '#2b2b2b', contrast: '#ffffff' },
	{ id: 'white', value: '#f4f4f0', contrast: '#1f1d1a' },
	{ id: 'pink', value: '#ed88ba', contrast: '#1f1d1a' },
	{ id: 'brown', value: '#794f2d', contrast: '#ffffff' },
	{ id: 'grey', value: '#a8a8a8', contrast: '#1f1d1a' },
	{ id: 'teal', value: '#136260', contrast: '#ffffff' }
] as const;

export type PlayerColorId = (typeof PLAYER_COLORS)[number]['id'];

/** Default colour of the n-th player (0-based): distinct colours while the palette lasts */
export const defaultColor = (index: number): PlayerColorId => PLAYER_COLORS[index % PLAYER_COLORS.length].id;

/** Inline style of a badge in a player's colour (undefined = keep the theme accent) */
export function colorStyle(id: string | undefined): string | undefined {
	const c = PLAYER_COLORS.find((p) => p.id === id);
	return c ? `background: ${c.value}; color: ${c.contrast}; border-color: ${c.value}` : undefined;
}
