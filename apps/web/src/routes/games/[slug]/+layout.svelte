<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import type { Library } from '@meeple-marshal/shared';
	import { api } from '#lib/api.ts';
	import GameActionsMenu from '#lib/components/GameActionsMenu.svelte';
	import ComplexityLevel from '#lib/components/ComplexityLevel.svelte';
	import GameDescription from '#lib/components/GameDescription.svelte';
	import GameFacts from '#lib/components/GameFacts.svelte';
	import { i18n, t, tn } from '#lib/i18n/index.svelte.ts';
	import { loadSession, SESSION_EVENT } from '#lib/session.ts';
	import { user } from '#lib/user.svelte.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	const game = $derived(data.game);
	const base = $derived(`/games/${game.slug}`);
	/** BGG-only game (no `games/` folder): same sheet, a basic game (timer) and its history, no rules or score sheet */
	const supported = $derived(data.supported);
	/** An expansion is played with its base game: no "New game", no history */
	const expansion = $derived(data.expansion);
	/** BGG image of the game, from the database */
	const cover = $derived(game.thumbnail);
	/** Melodice playlist: the game.yml link, else the Melodice URL built from the game id (same `name-year` pattern) */
	const melodiceUrl = $derived(game.melodiceUrl ?? `https://melodice.org/playlist/${encodeURIComponent(game.slug)}/`);
	const tabs = $derived(
		[
			{ href: base, label: supported ? t('game.tabs.rules') : t('game.tabs.about') },
			game.score && { href: `${base}/score`, label: t('game.tabs.score') },
			game.hasAutoma && { href: `${base}/solo`, label: t('game.tabs.solo') },
			!expansion && { href: `${base}/history`, label: t('game.tabs.history') }
		].filter((t): t is { href: string; label: string } => !!t)
	);
	/** schema.org data for search engines; `<` escaped so a text can never close the script tag */
	const jsonLd = $derived(
		JSON.stringify({
			'@context': 'https://schema.org',
			'@type': 'Game',
			name: game.name,
			url: page.url.origin + base,
			description: game.description,
			image: game.thumbnail,
			numberOfPlayers: { '@type': 'QuantitativeValue', minValue: game.players.min, maxValue: game.players.max },
			typicalAgeRange: game.age ? `${game.age}-` : undefined,
			sameAs: game.bggUrl
		}).replace(/</g, '\\u003c')
	);
	/** The game itself (players → setup → game) gets a compact header, without the descriptions */
	const playing = $derived(page.url.pathname === `${base}/play`);
	/** A game saved in the browser: offer to continue it (read after navigation, localStorage is client-only) */
	let inProgress = $state(false);
	$effect(() => {
		void page.url.href;
		inProgress = !!loadSession(game.slug);
	});
	// Ended from the banner: no navigation happens
	$effect(() => {
		const refresh = () => (inProgress = !!loadSession(game.slug));
		window.addEventListener(SESSION_EVENT, refresh);
		return () => window.removeEventListener(SESSION_EVENT, refresh);
	});
	/** The player's library, for the favourite and "My library" actions of the ⋮ menu */
	let library = $state<Library>();
	$effect(() => {
		const owner = user.owner;
		library = undefined;
		if (owner) api().library(owner).then((lib) => (library = lib), () => {});
	});
	/** The game in progress was ended from the ⋮ menu: leave the game screen, which still holds it */
	function ended() {
		inProgress = false;
		if (playing) goto(base);
	}
</script>

<svelte:head>
	{@html `<script type="application/ld+json">${jsonLd}</script>`}
	{#if game.hasTheme}<link rel="stylesheet" href="/api/games/{game.slug}/theme.css" />{/if}
</svelte:head>

<div data-game={game.slug} class="game">
	{#if playing}
	<header class="row compact">
		<a href={base} class="back" aria-label={t('game.backToSheet')}>←</a>
		<h1 lang={game.locale}>{game.name}</h1>
		<a class="button ghost" href={melodiceUrl} target="_blank" rel="noopener">{t('game.melodice')}</a>
		<GameActionsMenu id={game.slug} name={game.name} {library} onlibrary={(lib) => (library = lib)} onend={ended} />
	</header>
	{:else}
	<header class:with-cover={!!cover}>
		{#if cover}
			<figure class="cover">
				<img src={cover} alt={game.name} loading="lazy" width="160" height="160" />
			</figure>
		{/if}
		<div class="stack intro">
			<div class="row title">
				<h1 lang={game.locale}>{game.name}</h1>
				{#if !expansion}
					<div class="row">
						<a class="button" href="{base}/play">{inProgress ? t('game.continueGame') : t('game.newGame')}</a>
						<GameActionsMenu id={game.slug} name={game.name} {library} onlibrary={(lib) => (library = lib)} onend={ended} />
					</div>
				{/if}
			</div>
			<p class="muted">
				{t('common.playersRange', { ...game.players })}{#if game.duration.max}
					· {t('common.durationRange', { ...game.duration })}{/if}{#if game.age}
					· {game.age}+{/if}{#if game.complexity}
					· <ComplexityLevel level={game.complexity} />{/if}
			</p>
			{#if data.baseGames.length}
				<p class="base-games">
					{tn('game.baseGames', data.baseGames.length)}
					{#each data.baseGames as baseGame, i (baseGame.id)}{#if i}, {/if}<a href="/games/{encodeURIComponent(baseGame.id)}">{baseGame.name}</a>{/each}
				</p>
			{/if}
			{#if game.locale !== i18n.locale}
				<p class="notice muted" lang={i18n.locale}>
					{t('game.untranslated', { language: i18n.languageName(i18n.locale), original: i18n.languageName(game.locale) })}
				</p>
			{/if}
			{#if game.description}<GameDescription text={game.description} title={game.name} lang={game.locale} />{/if}
			<!-- Facts (release, credits, tags) only on the game's main page, to keep the other tabs compact -->
			{#if page.url.pathname === base}<GameFacts {game} />{/if}
			{#if tabs.length > 1}
			<nav class="row" aria-label={game.name}>
				{#each tabs as tab (tab.href)}
					<a href={tab.href} aria-current={page.url.pathname === tab.href ? 'page' : undefined}>{tab.label}</a>
				{/each}
			</nav>
			{/if}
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
	/* Phones: back arrow and title fill the first line, Melodice and the menu go to the next one */
	@media (max-width: 640px) {
		header.compact { flex-wrap: wrap; }
		.compact h1 { flex-basis: calc(100% - 3rem); }
	}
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
	@media (max-width: 560px) {
		header.with-cover { grid-template-columns: 1fr; }
		.cover { max-width: 200px; }
	}
	.notice { font-size: 0.9rem; font-style: italic; }
	.base-games { margin: 0; }
</style>
