<script lang="ts">
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { AutomaOptions } from '#lib/session.ts';
	import type { AutomaDeck } from '@meeple-marshal/shared';

	/**
	 * Options of a card-deck automa picked before it starts: how many cards are dealt in each harder variant
	 * (difficulty) and the round draw (rival objectives). Used in the game mode step and in the automa panel.
	 */
	let { deck, options = $bindable() }: { deck: AutomaDeck; options: AutomaOptions } = $props();

	const variantOf = (id: string) => deck.difficulty?.variants.find((v) => v.id === id);
	/** Cards still free for a variant picker: the cards with a variant minus those already taken by the other pickers */
	const pickable = (id: string, max: number) => {
		const others = Object.entries(options.counts).reduce((n, [v, c]) => (v === id ? n : n + c), 0);
		return Math.min(max, (deck.difficulty?.cards ?? 0) - others);
	};
	/** Total difficulty level: sum of each variant's points × cards */
	const level = $derived(
		Object.entries(options.counts).reduce((n, [v, c]) => n + (variantOf(v)?.points ?? 0) * c, 0)
	);
</script>

{#if deck.difficulty}
	{#each deck.difficulty.variants as v (v.id)}
		<label class="row">
			{v.label}
			<select
				bind:value={() => options.counts[v.id] ?? 0, (n) => (options = { ...options, counts: { ...options.counts, [v.id]: Number(n) } })}
			>
				{#each Array.from({ length: pickable(v.id, v.max) + 1 }, (_, i) => i) as n (n)}<option value={n}>{n}</option>{/each}
			</select>
		</label>
	{/each}
	<span class="muted">{t('solo.level', { label: deck.difficulty.label, n: level })}</span>
{/if}
{#if deck.roundDraw}
	{@const rd = deck.roundDraw}
	{#if rd.optional}
		<label class="row">
			<input type="checkbox" bind:checked={() => options.useDraw ?? false, (v) => (options = { ...options, useDraw: v })} />
			{t('solo.draw.use', { label: rd.label })}
		</label>
	{/if}
	{#if (options.useDraw ?? !rd.optional) && rd.counts.length > 1}
		<label class="row">
			{t('solo.draw.count')}
			<select bind:value={() => options.drawCount ?? rd.count, (n) => (options = { ...options, drawCount: Number(n) })}>
				{#each rd.counts as n (n)}<option value={n}>{n}</option>{/each}
			</select>
		</label>
	{/if}
{/if}
