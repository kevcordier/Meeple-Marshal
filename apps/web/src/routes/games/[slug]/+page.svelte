<script lang="ts">
	import { page } from '$app/state';
	import GameExpansions from '#lib/components/GameExpansions.svelte';
	import GameRelations from '#lib/components/GameRelations.svelte';
	import RuleSearch from '#lib/components/RuleSearch.svelte';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import { api } from '#lib/api.ts';
	import { md } from '#lib/markdown.ts';
	import { requestGameUrl } from '#lib/game-search.ts';
	import type { RuleSearchHit } from '@meeple-marshal/shared';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const game = $derived(data.game);

	/** `?modules=a,b` (link from the setup): rules of the game + those of these modules */
	const modules = $derived.by(() => {
		const m = page.url.searchParams.get('modules');
		return m === null ? undefined : m.split(',').filter(Boolean);
	});
	const rules = $derived(
		modules ? game.rules.filter((r) => !r.module || modules.includes(r.module)) : game.rules
	);
	/** Name of a module = name of the pool item of the same id */
	const moduleName = (id: string) =>
		Object.values(game.setup?.pools ?? {})
			.flat()
			.find((i) => i.id === id)?.name ?? id;

	/**
	 * Popularity: an opening of the game page counts once per game per browser session (the "searched" signal).
	 * Expansions are not scored; errors are ignored.
	 */
	$effect(() => {
		if (data.expansion) return;
		const id = game.slug;
		const key = `mm:viewed:${id}`;
		try {
			if (sessionStorage.getItem(key)) return;
			sessionStorage.setItem(key, '1');
		} catch {
			// Storage unavailable: the view is still counted
		}
		api()
			.trackView(id)
			.catch(() => {});
	});

	const jump = (hit: RuleSearchHit) =>
		document.getElementById(hit.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
</script>

<GameExpansions expansions={game.expansions} locale={game.locale} />
<GameRelations gameId={game.slug} relations={game.relations} />

{#if data.expansion}
	<p class="card muted">{t('bggGame.expansionNotice')}</p>
{:else if !data.supported}
	<p class="card muted">
		{t('bggGame.notSupported')}
		<a href={requestGameUrl(game.name)} target="_blank" rel="noopener">{t('bggGame.requestSupport')}</a>
	</p>
{:else}
<RuleSearch slug={game.slug} {modules} onselect={jump} sticky />

{#if modules && game.rules.some((r) => r.module)}
	<p class="muted notice">
		{t('rules.filtered', { modules: modules.map(moduleName).join(', ') || '—' })}
		<a href="?">{t('rules.showAll')}</a>
	</p>
{/if}

{#if rules.length}
	{#if game.rulesLocale !== i18n.locale && game.rulesLocale !== game.locale}
		<p class="muted notice">
			{t('rules.untranslated', { language: i18n.languageName(i18n.locale), original: i18n.languageName(game.rulesLocale) })}
		</p>
	{/if}
	<article class="card rules" lang={game.rulesLocale}>
		{#each rules as section (section.id)}
			<section id={section.id}>
				<svelte:element this={`h${Math.min(section.level + 1, 6)}`}>{section.title}</svelte:element>
				{@html md(section.markdown)}
			</section>
		{/each}
	</article>
{:else}
	<p class="muted">{@html t('rules.none', { path: `games/${game.slug}/rules/` })}</p>
{/if}
{/if}

<style>
	.rules { margin-top: 1rem; }
	section { scroll-margin-top: 6rem; }
	.notice { font-size: 0.9rem; font-style: italic; }
</style>
