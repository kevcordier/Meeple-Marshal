<script lang="ts">
	import logo from '#lib/assets/logo.svg';
	import poweredByBgg from '#lib/assets/powered-by-bgg.png';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import GlobalSearch from '#lib/components/GlobalSearch.svelte';
	import LoadingBar from '#lib/components/LoadingBar.svelte';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import { alternates, LANG_PARAM, localeUrl, OG_LOCALES } from '#lib/seo.ts';
	import { user } from '#lib/user.svelte.ts';
	import { isLocale, LOCALE_NAMES, LOCALES } from '@meeple-marshal/shared';
	import '../app.css';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// Language negotiated by hooks.server.ts (cookie or browser); then the selector decides
	i18n.locale = untrack(() => data.locale);

	const title = $derived(page.data.seo?.title ?? `${t('app.title')} · ${t('app.tagline')}`);
	const description = $derived(page.data.seo?.description ?? t('app.description'));
	const canonical = $derived(localeUrl(page.url.origin, page.url.pathname, i18n.locale));
	const languages = $derived(alternates(page.url.origin, page.url.pathname));

	const links = $derived([
		{ href: '/', label: t('nav.search') },
		{ href: '/library', label: t('nav.library') },
		{ href: '/history', label: t('nav.history') },
		// Importing BGG games is for admins only (the API refuses the others)
		...(user.account?.role === 'admin' ? [{ href: '/import', label: t('nav.import') }] : [])
	]);

	// Session check; a signed-in user gets the language saved in the account
	onMount(async () => {
		// Tags hooks.server.ts adds to client-only pages: this layout's own take over (the <title> stays,
		// document.title writes into it)
		document.querySelectorAll('[data-fallback-head]:not(title)').forEach((el) => el.remove());
		await user.load().catch(() => (user.account = null));
		const saved = user.account?.locale;
		if (saved && saved !== i18n.locale) await i18n.set(saved);
	});

	function changeLocale(e: Event) {
		const value = (e.currentTarget as HTMLSelectElement).value;
		if (!isLocale(value)) return;
		// A page opened in a language (?lang=) keeps its URL in step, so a reload or a shared link stays in that one
		if (page.url.searchParams.has(LANG_PARAM)) {
			const url = new URL(page.url.href);
			url.searchParams.set(LANG_PARAM, value);
			replaceState(url, page.state);
		}
		i18n.set(value);
		if (user.account) user.update({ locale: value }).catch(() => {});
	}
</script>

<svelte:head>
	<link rel="icon" href={logo} type="image/svg+xml" />
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={canonical} />
	{#each languages as alt (alt.hreflang)}<link rel="alternate" hreflang={alt.hreflang} href={alt.href} />{/each}
	<meta property="og:site_name" content="MeepleMarshal" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonical} />
	<meta property="og:locale" content={OG_LOCALES[i18n.locale]} />
	{#if page.data.seo?.image}<meta property="og:image" content={page.data.seo.image} />{/if}
	<meta name="twitter:card" content={page.data.seo?.image ? 'summary_large_image' : 'summary'} />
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
		<img src={poweredByBgg} alt={t('footer.poweredBy')} width="150" height="44" />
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
	.bgg-badge { display: inline-block; line-height: 0; }
	.bgg-badge img { height: 44px; width: auto; }
</style>
