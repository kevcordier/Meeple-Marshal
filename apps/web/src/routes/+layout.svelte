<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import { isLocale, LOCALE_NAMES, LOCALES } from '@ubc/shared';
	import '../app.css';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// Langue négociée par hooks.server.ts (cookie ou navigateur) ; ensuite c'est le sélecteur qui décide
	i18n.locale = untrack(() => data.locale);

	const links = $derived([
		{ href: '/', label: t('nav.library') },
		{ href: '/pick', label: t('nav.pick') },
		{ href: '/history', label: t('nav.history') }
	]);

	function changeLocale(e: Event) {
		const value = (e.currentTarget as HTMLSelectElement).value;
		if (isLocale(value)) i18n.set(value);
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>{t('app.title')}</title>
</svelte:head>

<header>
	<a class="brand" href="/">🎲 UBC</a>
	<nav>
		{#each links as link (link.href)}
			<a href={link.href} aria-current={page.url.pathname === link.href ? 'page' : undefined}>{link.label}</a>
		{/each}
	</nav>
	<select class="locale" aria-label={t('nav.language')} value={i18n.locale} onchange={changeLocale}>
		{#each LOCALES as locale (locale)}
			<option value={locale} lang={locale}>{LOCALE_NAMES[locale]}</option>
		{/each}
	</select>
</header>

<main>
	{@render children()}
</main>

<style>
	header {
		display: flex;
		gap: 1.5rem;
		align-items: center;
		padding: 0.75rem 1.25rem;
		background: var(--surface);
		border-bottom: 1px solid var(--border);
	}
	.brand { font-weight: 700; text-decoration: none; color: var(--text); }
	nav { display: flex; gap: 1rem; }
	.locale { margin-left: auto; width: auto; }
	nav a { text-decoration: none; color: var(--muted); }
	nav a[aria-current='page'] { color: var(--text); font-weight: 600; }
	main { max-width: 960px; margin: 0 auto; padding: 1.25rem; }
</style>
