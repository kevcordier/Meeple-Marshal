/**
 * Player colours: a generic palette of the usual board game pawn colours. Several players may share a
 * colour (teams). Labels are translated with the `color.<id>` i18n keys.
 */
export const PLAYER_COLORS = [
	{ id: 'red', value: '#d1342f', contrast: '#ffffff' },
	{ id: 'blue', value: '#2f6fd1', contrast: '#ffffff' },
	{ id: 'green', value: '#2e9a4b', contrast: '#ffffff' },
	{ id: 'yellow', value: '#f2c230', contrast: '#1f1d1a' },
	{ id: 'purple', value: '#7d4fc4', contrast: '#ffffff' },
	{ id: 'orange', value: '#ec7f22', contrast: '#1f1d1a' },
	{ id: 'black', value: '#2b2b2b', contrast: '#ffffff' },
	{ id: 'white', value: '#f4f4f0', contrast: '#1f1d1a' },
	{ id: 'pink', value: '#e86aa8', contrast: '#1f1d1a' },
	{ id: 'brown', value: '#8a5a33', contrast: '#ffffff' },
	{ id: 'grey', value: '#9a9a9a', contrast: '#1f1d1a' },
	{ id: 'teal', value: '#1f9e9a', contrast: '#ffffff' }
] as const;

export type PlayerColorId = (typeof PLAYER_COLORS)[number]['id'];

/** Default colour of the n-th player (0-based): distinct colours while the palette lasts */
export const defaultColor = (index: number): PlayerColorId => PLAYER_COLORS[index % PLAYER_COLORS.length].id;

/** Inline style of a badge in a player's colour (undefined = keep the theme accent) */
export function colorStyle(id: string | undefined): string | undefined {
	const c = PLAYER_COLORS.find((p) => p.id === id);
	return c ? `background: ${c.value}; color: ${c.contrast}; border-color: ${c.value}` : undefined;
}
