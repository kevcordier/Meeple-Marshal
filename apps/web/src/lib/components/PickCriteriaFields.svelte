<script lang="ts">
	import { t } from '#lib/i18n/index.svelte.ts';
	import { tagLabel } from '#lib/tags.ts';
	import { COMPLEXITIES, hasCriteria, type Complexity, type PickCriteria, type PickOptions } from '@meeple-marshal/shared';
	import type { Snippet } from 'svelte';

	/**
	 * The picker criteria (players, time, complexity level, tag, mechanic).
	 * Used by the random picker and by the library advanced search.
	 */
	let {
		criteria = $bindable({}),
		options,
		heading = true,
		children
	}: {
		criteria?: PickCriteria;
		/** Values of the advanced filters (tags, mechanics) */
		options: PickOptions;
		/** Show the "Search criteria" title */
		heading?: boolean;
		/** Content placed between the header and the criteria (e.g. username field) */
		children?: Snippet;
	} = $props();

	/** One complexity level = both bounds on that level (the API keeps min/max bounds) */
	const getComplexity = () => (criteria.minWeight === criteria.maxWeight ? criteria.minWeight : undefined);
	const setComplexity = (c: Complexity | undefined) => {
		criteria.minWeight = c;
		criteria.maxWeight = c;
	};

	const PLAYERS = Array.from({ length: 12 }, (_, i) => i + 1);
	const MINUTES = [15, 30, 45, 60, 90, 120, 180, 240];
	/** Tags sorted by their label in the current language */
	const tags = $derived(
		options.tags.map((id) => ({ id, label: tagLabel(id) })).sort((a, b) => a.label.localeCompare(b.label))
	);
</script>

{#if heading}<h2>{t('pick.criteria')}</h2>{/if}

{@render children?.()}

<div class="fields">
	<label>
		{t('pick.players')}
		<select bind:value={criteria.players}>
			<option value={undefined}>{t('pick.choose')}</option>
			{#each PLAYERS as n (n)}<option value={n}>{n}</option>{/each}
		</select>
	</label>
	<label>
		{t('pick.minTime')}
		<select bind:value={criteria.minTime}>
			<option value={undefined}>{t('pick.choose')}</option>
			{#each MINUTES as n (n)}<option value={n} disabled={criteria.maxTime !== undefined && n > criteria.maxTime}>{n}</option>{/each}
		</select>
	</label>
	<label>
		{t('pick.maxTime')}
		<select bind:value={criteria.maxTime}>
			<option value={undefined}>{t('pick.choose')}</option>
			{#each MINUTES as n (n)}<option value={n} disabled={criteria.minTime !== undefined && n < criteria.minTime}>{n}</option>{/each}
		</select>
	</label>
	<label>
		{t('pick.complexity')}
		<select bind:value={getComplexity, setComplexity}>
			<option value={undefined}>{t('pick.choose')}</option>
			{#each COMPLEXITIES as c (c)}<option value={c}>{t(`game.complexity.${c}`)}</option>{/each}
		</select>
	</label>
	<label>
		{t('pick.tag')}
		<select bind:value={criteria.tag}>
			<option value={undefined}>{t('pick.choose')}</option>
			{#each tags as tag (tag.id)}<option value={tag.id}>{tag.label}</option>{/each}
		</select>
	</label>
	<label>
		{t('pick.mechanic')}
		<select bind:value={criteria.mechanicId}>
			<option value={undefined}>{t('pick.choose')}</option>
			{#each options.mechanics as m (m.id)}<option value={m.id}>{m.name}</option>{/each}
		</select>
	</label>
</div>

{#if hasCriteria(criteria)}
	<div class="center">
		<button type="button" class="ghost" onclick={() => (criteria = {})}>{t('pick.reset')}</button>
	</div>
{/if}

<style>
	h2 { margin: 0; }
	.fields { display: grid; gap: 0.75rem; grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr)); }
	.fields select { width: 100%; }
	.center { display: flex; justify-content: center; }
</style>
