<script lang="ts">
	import { page } from '$app/state';
	import RuleSearch from '#lib/components/RuleSearch.svelte';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import { md } from '#lib/markdown.ts';
	import type { RuleSearchHit } from '@ubc/shared';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const game = $derived(data.game);

	/** `?modules=a,b` (lien depuis la mise en place) : règles du jeu + celles de ces modules */
	const modules = $derived.by(() => {
		const m = page.url.searchParams.get('modules');
		return m === null ? undefined : m.split(',').filter(Boolean);
	});
	const rules = $derived(
		modules ? game.rules.filter((r) => !r.module || modules.includes(r.module)) : game.rules
	);
	/** Nom d'un module = nom de l'élément de réserve du même id */
	const moduleName = (id: string) =>
		Object.values(game.setup?.pools ?? {})
			.flat()
			.find((i) => i.id === id)?.name ?? id;

	const jump = (hit: RuleSearchHit) =>
		document.getElementById(hit.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
</script>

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

<style>
	.rules { margin-top: 1rem; }
	section { scroll-margin-top: 6rem; }
	.notice { font-size: 0.9rem; font-style: italic; }
</style>
