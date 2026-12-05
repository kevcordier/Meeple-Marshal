<script lang="ts">
	import logo from '#lib/assets/logo.svg';
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import GlobalSearch from '#lib/components/GlobalSearch.svelte';
	import LoadingBar from '#lib/components/LoadingBar.svelte';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import { user } from '#lib/user.svelte.ts';
	import { isLocale, LOCALE_NAMES, LOCALES } from '@meeple-marshal/shared';
	import '../app.css';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// Language negotiated by hooks.server.ts (cookie or browser); then the selector decides
	i18n.locale = untrack(() => data.locale);

	const links = $derived([
		{ href: '/', label: t('nav.search') },
		{ href: '/library', label: t('nav.library') },
		{ href: '/history', label: t('nav.history') },
		// Importing BGG games is for admins only (the API refuses the others)
		...(user.account?.role === 'admin' ? [{ href: '/import', label: t('nav.import') }] : [])
	]);

	// Session check; a signed-in user gets the language saved in the account
	onMount(async () => {
		await user.load().catch(() => (user.account = null));
		const saved = user.account?.locale;
		if (saved && saved !== i18n.locale) await i18n.set(saved);
	});

	function changeLocale(e: Event) {
		const value = (e.currentTarget as HTMLSelectElement).value;
		if (!isLocale(value)) return;
		i18n.set(value);
		if (user.account) user.update({ locale: value }).catch(() => {});
	}
</script>

<svelte:head>
	<link rel="icon" href={logo} type="image/svg+xml" />
	<title>{t('app.title')}</title>
</svelte:head>

<LoadingBar />

<header>
	<a class="brand" href="/"><img src={logo} alt="" width="32" height="32" />MeepleMarshal</a>
	<nav>
		{#each links as link (link.href)}
			<a href={link.href} aria-current={page.url.pathname === link.href ? 'page' : undefined}>{link.label}</a>
		{/each}
	</nav>
	<GlobalSearch />
	<select class="locale" aria-label={t('nav.language')} value={i18n.locale} onchange={changeLocale}>
		{#each LOCALES as locale (locale)}
			<option value={locale} lang={locale}>{LOCALE_NAMES[locale]}</option>
		{/each}
	</select>
	{#if user.account}
		<a class="account" href="/account" aria-current={page.url.pathname === '/account' ? 'page' : undefined}>
			{user.account.email}
		</a>
	{:else if user.ready}
		<a class="account" href="/login?next={encodeURIComponent(page.url.pathname)}">{t('nav.signIn')}</a>
	{/if}
</header>

<main>
	{@render children()}
</main>

<footer>
	<a class="bgg-badge" href="https://boardgamegeek.com" target="_blank" rel="noopener noreferrer">
		{t('footer.poweredBy')}
	</a>
	<p>
		{t('footer.bggData')}
		<a href="https://boardgamegeek.com/using_the_xml_api" target="_blank" rel="noopener noreferrer">{t('footer.terms')}</a>
	</p>
	<p>{t('footer.rights')}</p>
	<p><a href="https://ko-fi.com/frisoty" target="_blank" rel="noopener noreferrer">{t('footer.support')}</a></p>
	<p>© {new Date().getFullYear()} {t('app.title')}</p>
</footer>

<style>
	header {
		display: flex;
		gap: 1.5rem;
		align-items: center;
		padding: 0.75rem 1.25rem;
		background: var(--surface);
		border-bottom: 1px solid var(--border);
	}
	.brand { display: flex; align-items: center; gap: 0.5rem; font-weight: 700; text-decoration: none; color: var(--text); }
	nav { display: flex; gap: 1rem; }
	.locale { width: auto; }
	header > :global(.trigger) { margin-left: auto; }
	nav a, .account { text-decoration: none; color: var(--muted); }
	.account { max-width: 14rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	nav a[aria-current='page'] { color: var(--text); font-weight: 600; }
	main { max-width: 960px; margin: 0 auto; padding: 1.25rem; }
	footer {
		max-width: 960px;
		margin: 2rem auto 0;
		padding: 1.25rem;
		border-top: 1px solid var(--border);
		color: var(--muted);
		font-size: 0.85rem;
		display: grid;
		gap: 0.4rem;
		justify-items: start;
	}
	footer p { margin: 0; }
	.bgg-badge {
		display: inline-block;
		padding: 0.25rem 0.6rem;
		border-radius: 6px;
		background: #3f3a60;
		color: #ff5100;
		font-weight: 700;
		text-decoration: none;
	}
</style>
