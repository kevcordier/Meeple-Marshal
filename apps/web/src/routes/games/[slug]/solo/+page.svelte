<script lang="ts">
	import AutomaPanel from '#lib/components/AutomaPanel.svelte';
	import ExpansionPicker from '#lib/components/ExpansionPicker.svelte';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { available } from '@meeple-marshal/shared';
	import type { AutomaProgress } from '#lib/session.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const game = $derived(data.game);

	let expansions = $state<string[]>([]);
	let progress = $state<AutomaProgress>();
	/** Index in `game.automas`: the game's own automa or one brought by a module (scenario) */
	let choice = $state(0);
	const automas = $derived(game.automas ?? []);
	/** Expansion the chosen automa needs and that is not ticked (automa.yml → expansion) */
	const missing = $derived.by(() => {
		const a = automas[choice];
		return a && !available(a, expansions) ? game.expansions.find((e) => e.id === a.expansion)?.name ?? a.expansion : undefined;
	});
</script>

<div class="card stack">
	<ExpansionPicker slug={game.slug} expansions={game.expansions} bind:selected={expansions} />
	{#if automas.length > 1}
		<label class="stack">
			<span>{t('solo.choose')}</span>
			<select bind:value={choice} onchange={() => (progress = undefined)}>
				{#each automas as a, i (a.module ?? '')}<option value={i}>{a.name}</option>{/each}
			</select>
		</label>
	{/if}
	{#if missing}
		<p class="muted">{t('solo.needsExpansion', { expansion: missing })}</p>
	{:else}
		{#key choice}
			<AutomaPanel slug={game.slug} {expansions} module={automas[choice]?.module} players={1} bind:progress />
		{/key}
	{/if}
</div>
