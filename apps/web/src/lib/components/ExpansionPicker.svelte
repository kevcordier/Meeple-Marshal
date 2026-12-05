<script lang="ts">
	import { api } from '#lib/api.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { user } from '#lib/user.svelte.ts';
	import type { Expansion } from '@meeple-marshal/shared';

	let {
		slug,
		expansions,
		selected = $bindable([]),
		owned = $bindable(),
		keepSelection = false,
		legend = t('common.expansionsPlayed')
	}: {
		slug: string;
		expansions: Expansion[];
		selected: string[];
		/** Expansions owned according to the library (undefined when unknown) */
		owned?: string[];
		/** Do not replace `selected` by the owned expansions (selection received from another page) */
		keepSelection?: boolean;
		/** Fieldset title (default: "Expansions in play") */
		legend?: string;
	} = $props();

	// Pre-ticks the expansions owned according to the library
	$effect(() => {
		if (!user.owner || !expansions.length) return;
		api()
			.library(user.owner)
			.then((lib) => {
				owned = lib.ownedExpansions[slug] ?? [];
				if (!keepSelection) selected = owned;
			})
			.catch(() => {});
	});
</script>

{#if expansions.length}
	<fieldset class="stack">
		<legend class="muted">{legend}</legend>
		<div class="row">
			{#each expansions as exp (exp.id)}
				<label class="row"><input type="checkbox" value={exp.id} bind:group={selected} /> {exp.name}</label>
			{/each}
		</div>
	</fieldset>
{/if}

<style>
	fieldset { border: none; padding: 0; margin: 0; }
	legend { padding: 0; margin-bottom: 0.25rem; }
</style>
