<script lang="ts">
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { Expansion } from '@meeple-marshal/shared';

	let { expansions, locale }: { expansions: Expansion[]; locale: string } = $props();

	let list = $state<HTMLUListElement>();
	let width = $state(0);
	let expanded = $state(false);
	// Number of grid columns at the current width: collapsed view shows two rows.
	let columns = $derived.by(() => {
		if (!list || !width) return expansions.length;
		return getComputedStyle(list).gridTemplateColumns.split(' ').length;
	});
	let limit = $derived(expanded ? expansions.length : columns * 2);
</script>

{#if expansions.length}
	<section class="card expansions" aria-labelledby="expansions-title">
		<h2 id="expansions-title">{t('game.expansions.title')}</h2>
		<ul id="expansions-list" bind:this={list} bind:clientWidth={width}>
			{#each expansions as expansion, i (expansion.id)}
				<li hidden={i >= limit}>
					{#if expansion.thumbnail}
						<img src={expansion.thumbnail} alt="" loading="lazy" width="48" height="48" />
					{:else}
						<span class="placeholder" aria-hidden="true"></span>
					{/if}
					<span class="name" lang={locale}>
						<!-- An expansion with BGG data has its own page -->
						{#if expansion.gameId}
							<a href="/games/{encodeURIComponent(expansion.gameId)}">{expansion.name}</a>
						{:else}
							{expansion.name}
						{/if}
						{#if expansion.year}<span class="muted">({expansion.year})</span>{/if}
					</span>
				</li>
			{/each}
		</ul>
		{#if expansions.length > columns * 2}
			<button type="button" class="ghost more" aria-expanded={expanded} aria-controls="expansions-list"
				onclick={() => (expanded = !expanded)}
			>{expanded ? t('game.expansions.showLess') : t('game.expansions.showAll', { count: expansions.length })}</button>
		{/if}
	</section>
{/if}

<style>
	.expansions { margin-top: 1rem; }
	h2 { margin: 0 0 0.75rem; font-size: 1.15rem; }
	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr));
		gap: 0.6rem 1rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li[hidden] { display: none; }
	.more { display: block; margin: 0.75rem auto 0; }
	li { display: flex; align-items: center; gap: 0.6rem; min-width: 0; }
	img, .placeholder {
		flex: none;
		width: 48px;
		height: 48px;
		object-fit: contain;
		border-radius: var(--radius);
		background: var(--surface);
	}
	.name { overflow-wrap: anywhere; }
</style>
