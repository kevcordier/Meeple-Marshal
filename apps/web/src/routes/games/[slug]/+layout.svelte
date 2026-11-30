<script lang="ts">
	import { page } from '$app/state';
	import { coverUrl } from '#lib/api.ts';
	import GameFacts from '#lib/components/GameFacts.svelte';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import { loadSession } from '#lib/session.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	const game = $derived(data.game);
	const base = $derived(`/games/${game.slug}`);
	const tabs = $derived(
		[
			{ href: base, label: t('game.tabs.rules') },
			game.score && { href: `${base}/score`, label: t('game.tabs.score') },
			game.hasAutoma && { href: `${base}/solo`, label: t('game.tabs.solo') },
			{ href: `${base}/history`, label: t('game.tabs.history') }
		].filter((t): t is { href: string; label: string } => !!t)
	);
	/** The game itself (players → setup → game) gets a compact header, without the descriptions */
	const playing = $derived(page.url.pathname === `${base}/play`);
	/** A game saved in the browser: offer to continue it (read after navigation, localStorage is client-only) */
	let inProgress = $state(false);
	$effect(() => {
		void page.url.pathname;
		inProgress = !!loadSession(game.slug);
	});
</script>

<svelte:head>
	<title>{game.name} · UBC</title>
	{#if game.hasTheme}<link rel="stylesheet" href="/api/games/{game.slug}/theme.css" />{/if}
</svelte:head>

<div data-game={game.slug} class="game">
	{#if playing}
	<header class="row compact">
		<a href={base} class="back" aria-label={t('game.backToSheet')}>←</a>
		<h1 lang={game.locale}>{game.name}</h1>
		{#if game.melodiceUrl}
			<a class="button ghost" href={game.melodiceUrl} target="_blank" rel="noopener">{t('game.melodice')}</a>
		{/if}
	</header>
	{:else}
	<header class:with-cover={game.hasCover}>
		{#if game.hasCover}
			<figure class="cover">
				<img src={coverUrl(game.slug)} alt={game.name} loading="lazy" width="160" height="160" />
				{#if game.coverCredit}
					<figcaption class="muted">{t('game.coverCredit', { credit: game.coverCredit })}</figcaption>
				{/if}
			</figure>
		{/if}
		<div class="stack intro">
			<div class="row title">
				<h1 lang={game.locale}>{game.name}</h1>
				<div class="row">
					{#if game.melodiceUrl}
						<a class="button ghost" href={game.melodiceUrl} target="_blank" rel="noopener">{t('game.melodice')}</a>
					{/if}
					<a class="button" href="{base}/play">{inProgress ? t('game.continueGame') : t('game.newGame')}</a>
				</div>
			</div>
			<p class="muted">
				{t('common.playersRange', { ...game.players })} · {t('common.durationRange', { ...game.duration })}{#if game.age}
					· {game.age}+{/if}
			</p>
			{#if game.locale !== i18n.locale}
				<p class="notice muted" lang={i18n.locale}>
					{t('game.untranslated', { language: i18n.languageName(i18n.locale), original: i18n.languageName(game.locale) })}
				</p>
			{/if}
			{#if game.description}<p lang={game.locale}>{game.description}</p>{/if}
			<!-- Facts (release, credits, tags) only on the game's main page, to keep the other tabs compact -->
			{#if page.url.pathname === base}<GameFacts {game} />{/if}
			<nav class="row">
				{#each tabs as tab (tab.href)}
					<a href={tab.href} aria-current={page.url.pathname === tab.href ? 'page' : undefined}>{tab.label}</a>
				{/each}
			</nav>
		</div>
	</header>
	{/if}

	{@render children()}
</div>

<style>
	.game { background: var(--bg); margin: -1.25rem; padding: 1.25rem; min-height: 80vh; }
	.title { justify-content: space-between; }
	h1 { margin: 0; }
	nav a {
		text-decoration: none;
		padding: 0.35rem 0.8rem;
		border-radius: 999px;
		border: 1px solid var(--accent);
		color: var(--accent);
	}
	nav a[aria-current='page'] { background: var(--accent); color: var(--accent-contrast); }
	header { margin-bottom: 1.25rem; }
	header.compact { flex-wrap: nowrap; }
	.compact h1 { flex: 1; font-size: 1.5rem; }
	.back { text-decoration: none; font-size: 1.5rem; line-height: 1; padding: 0.2rem 0.4rem; }
	header.with-cover {
		display: grid;
		grid-template-columns: 160px minmax(0, 1fr);
		gap: 1.25rem;
		align-items: start;
	}
	.cover { margin: 0; display: grid; gap: 0.35rem; }
	.cover img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 1;
		object-fit: contain;
		border-radius: var(--radius);
		background: var(--surface);
	}
	figcaption { font-size: 0.75rem; line-height: 1.3; }
	@media (max-width: 560px) {
		header.with-cover { grid-template-columns: 1fr; }
		.cover { max-width: 200px; }
	}
	.notice { font-size: 0.9rem; font-style: italic; }
</style>
