<script lang="ts">
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { GameSuggestion } from '#lib/game-search.ts';

	/**
	 * Listbox of an autocomplete: the combobox input keeps the focus and drives `active` (aria-activedescendant =
	 * `optionId(id, active)`); the mouse highlights and picks an option.
	 */
	let {
		id,
		label,
		suggestions,
		active = $bindable(-1),
		onselect
	}: {
		id: string;
		label: string;
		suggestions: GameSuggestion[];
		active?: number;
		onselect: (suggestion: GameSuggestion) => void;
	} = $props();
</script>

<script lang="ts" module>
	/** Id of an option, for the aria-activedescendant of the combobox */
	export const optionId = (listId: string, i: number) => `${listId}-option-${i}`;
</script>

<ul {id} role="listbox" aria-label={label}>
	{#each suggestions as game, i (game.key)}
		<!-- Keyboard selection goes through the combobox input (aria-activedescendant) -->
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<li
			id={optionId(id, i)}
			role="option"
			aria-selected={i === active}
			onmousemove={() => (active = i)}
			onmousedown={(e) => e.preventDefault()}
			onclick={() => onselect(game)}
		>
			{#if game.cover}
				<img src={game.cover} alt="" loading="lazy" />
			{:else}
				<span class="no-cover" aria-hidden="true">🎲</span>
			{/if}
			<span class="name">{game.name}</span>
			<span class="meta muted">
				{[
					game.expansion ? t('bggGame.kind.expansion') : '',
					game.year ?? '',
					game.players ? t('common.playersShort', game.players) : ''
				]
					.filter(Boolean)
					.join(' · ')}
			</span>
		</li>
	{/each}
</ul>

<style>
	ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
	li {
		display: grid;
		grid-template-columns: 2.25rem 1fr auto;
		align-items: center;
		gap: 0.75rem;
		padding: 0.4rem 0.5rem;
		border-radius: 8px;
		cursor: pointer;
	}
	li[aria-selected='true'] { background: var(--bg); outline: 1px solid var(--accent); }
	img, .no-cover {
		width: 2.25rem;
		height: 2.25rem;
		border-radius: 6px;
		object-fit: cover;
		display: grid;
		place-items: center;
		background: var(--bg);
	}
	.name { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.meta { font-size: 0.85rem; white-space: nowrap; }
</style>
