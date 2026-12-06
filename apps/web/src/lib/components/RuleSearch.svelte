<script lang="ts">
	import { tick } from 'svelte';
	import { api } from '#lib/api.ts';
	import { onLocaleChange, t } from '#lib/i18n/index.svelte.ts';
	import type { RuleSearchHit } from '@meeple-marshal/shared';

	/** Search in the rules of a game; `modules` limits to the rules of the game + those of these modules. */
	let {
		slug,
		modules,
		onselect,
		sticky = false
	}: { slug: string; modules?: string[]; onselect: (hit: RuleSearchHit) => void; sticky?: boolean } = $props();

	let query = $state('');
	let hits = $state<RuleSearchHit[]>([]);
	let timer: ReturnType<typeof setTimeout>;

	$effect(() => {
		const q = query;
		const m = modules;
		const s = slug;
		clearTimeout(timer);
		if (q.trim().length < 2) {
			hits = [];
			return;
		}
		timer = setTimeout(async () => {
			try {
				hits = await api().searchRules(s, q, m);
			} catch {
				hits = [];
			}
		}, 200);
	});

	// The results shown are in the old language: start again from an empty search
	onLocaleChange(() => (query = ''));

	// Close the results first: they shift the page, so a scroll computed while they are open lands too low
	async function select(hit: RuleSearchHit) {
		query = '';
		hits = [];
		await tick();
		onselect(hit);
	}
</script>

<div class="search card" class:sticky>
	<input type="search" bind:value={query} placeholder={t('rules.search')} aria-label={t('rules.search')} />
	{#if hits.length}
		<ul>
			{#each hits as hit (hit.id)}
				<li>
					<button class="ghost hit" onclick={() => select(hit)}>
						<strong>{hit.title}</strong>
						<span class="muted">{hit.snippet}</span>
					</button>
				</li>
			{/each}
		</ul>
	{:else if query.trim().length >= 2}
		<p class="muted">{t('rules.noResult')}</p>
	{/if}
</div>

<style>
	.sticky { position: sticky; top: 0.5rem; z-index: 1; }
	.search input { width: 100%; }
	ul { list-style: none; padding: 0; margin: 0.5rem 0 0; display: grid; gap: 0.25rem; }
	.hit { width: 100%; text-align: left; border: none; display: grid; color: var(--text); }
	.hit:hover { background: var(--bg); }
</style>
