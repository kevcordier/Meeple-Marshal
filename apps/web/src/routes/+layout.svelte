<script lang="ts">
	import logo from '#lib/assets/logo.svg';
	import poweredByBgg from '#lib/assets/powered-by-bgg.png';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import GlobalSearch from '#lib/components/GlobalSearch.svelte';
	import LoadingBar from '#lib/components/LoadingBar.svelte';
	import WelcomeDialog from '#lib/components/WelcomeDialog.svelte';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import { alternates, LANG_PARAM, localeUrl, OG_LOCALES } from '#lib/seo.ts';
	import { activeSession, clearSession, SESSION_EVENT, type GameSession } from '#lib/session.ts';
	import { user } from '#lib/user.svelte.ts';
	import { isLocale, LOCALE_NAMES, LOCALES, type Locale } from '@meeple-marshal/shared';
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
		{ href: '/history', label: t('nav.history') }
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

	/** Game in progress in this browser: a banner leads back to it (hidden on its own game screen) */
	let active = $state<GameSession>();
	$effect(() => {
		void page.url.href;
		active = activeSession();
	});
	onMount(() => {
		const refresh = () => (active = activeSession());
		window.addEventListener(SESSION_EVENT, refresh);
		window.addEventListener('storage', refresh); // another tab
		return () => {
			window.removeEventListener(SESSION_EVENT, refresh);
			window.removeEventListener('storage', refresh);
		};
	});
	function endActive() {
		if (active && confirm(t('gameMenu.confirmEnd'))) clearSession(active.slug);
	}
	const activeHref = $derived(active && `/games/${encodeURIComponent(active.slug)}/play`);

	let welcome = $state<WelcomeDialog>();

	let scrollY = $state(0);
	function backToTop(e: MouseEvent) {
		e.preventDefault();
		const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
		window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
		// Keyboard users land at the start of the page too
		document.getElementById('main')?.focus({ preventScroll: true });
	}

	const LOCALE_FLAGS: Record<Locale, string> = { en: '🇬🇧', fr: '🇫🇷', de: '🇩🇪', es: '🇪🇸' };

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
	<meta property="og:site_name" content="Meeple Marshal" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonical} />
	<meta property="og:locale" content={OG_LOCALES[i18n.locale]} />
	{#if page.data.seo?.image}<meta property="og:image" content={page.data.seo.image} />{/if}
	{#if active?.hasTheme}<link rel="stylesheet" href="/api/games/{active.slug}/theme.css" />{/if}
	<meta name="twitter:card" content={page.data.seo?.image ? 'summary_large_image' : 'summary'} />
</svelte:head>

{#snippet localeSelect(className: string)}
	<select class={className} aria-label={t('nav.language')} value={i18n.locale} onchange={changeLocale}>
		{#each LOCALES as locale (locale)}
			<option value={locale} lang={locale}>{LOCALE_FLAGS[locale]} {LOCALE_NAMES[locale]}</option>
		{/each}
	</select>
{/snippet}

{#snippet accountIcon()}
	<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></svg>
{/snippet}

<svelte:window bind:scrollY />

<ul class="skip-links">
	<li><a href="#main">{t('nav.skipContent')}</a></li>
	<li><a href="#nav">{t('nav.skipNav')}</a></li>
	<li><a href="#search">{t('nav.skipSearch')}</a></li>
	<li><a href="#footer">{t('nav.skipFooter')}</a></li>
</ul>
<LoadingBar />
<WelcomeDialog bind:this={welcome} />

<header>
	<a class="brand" href="/" aria-label="Meeple Marshal"><img src={logo} alt="" width="32" height="32" /><span>Meeple Marshal</span></a>
	<nav id="nav" tabindex="-1">
		{#each links as link (link.href)}
			<a href={link.href} aria-current={page.url.pathname === link.href ? 'page' : undefined}>{link.label}</a>
		{/each}
	</nav>
	<GlobalSearch />
	{@render localeSelect('locale header-locale')}
	{#if user.account}
		<a class="account" href="/account" aria-label={user.account.email} aria-current={page.url.pathname === '/account' ? 'page' : undefined}>
			{@render accountIcon()}<span>{user.account.email}</span>
		</a>
	{:else if user.ready}
		<a class="account" href="/login?next={encodeURIComponent(page.url.pathname)}" aria-label={t('nav.signIn')}>
			{@render accountIcon()}<span>{t('nav.signIn')}</span>
		</a>
	{/if}
</header>

{#if active && page.url.pathname !== activeHref}
	<div class="in-progress" role="status" data-game={active.slug}>
		{#if active.thumbnail}<img src={active.thumbnail} alt="" width="40" height="40" />{/if}
		<span>{t('banner.inProgress', { name: active.name ?? active.slug })}</span>
		<a class="button" href={activeHref}>{t('banner.resume')}</a>
		<button type="button" class="ghost" onclick={endActive}>{t('banner.end')}</button>
	</div>
{/if}

<main id="main" tabindex="-1">
	{@render children()}
</main>

{#if scrollY > 400}
	<a class="back-to-top" href="#main" aria-label={t('nav.backToTop')} title={t('nav.backToTop')} onclick={backToTop}>
		<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
	</a>
{/if}

<footer id="footer" tabindex="-1">
	<a class="bgg-badge" href="https://boardgamegeek.com" target="_blank" rel="noopener noreferrer">
		<img src={poweredByBgg} alt={t('footer.poweredBy')} width="150" height="44" />
	</a>
	<p>
		{t('footer.bggData')}
		<a href="https://boardgamegeek.com/using_the_xml_api" target="_blank" rel="noopener noreferrer">{t('footer.terms')}</a>
	</p>
	<p>{t('footer.rights')}</p>
	<!-- Importing BGG games is for admins only (the API refuses the others) -->
	{#if user.account?.role === 'admin'}<p><a href="/import">{t('nav.import')}</a></p>{/if}
	<p><button type="button" class="tour" onclick={() => welcome?.open()}>{t('footer.tour')}</button></p>
	<p><a href="https://ko-fi.com/frisoty" target="_blank" rel="noopener noreferrer">{t('footer.support')}</a></p>
	<p>© {new Date().getFullYear()} {t('app.title')}</p>
	<!-- The header has no room for the language selector on narrow screens: it moves here -->
	{@render localeSelect('locale footer-locale')}
</footer>

<style>
	.skip-links { position: absolute; left: 0.5rem; top: 0; z-index: 100; margin: 0; padding: 0; list-style: none; }
	.skip-links a { position: absolute; top: -3rem; white-space: nowrap; padding: 0.5rem 1rem; background: var(--surface); }
	.skip-links a:focus { top: 0.5rem; }
	:is(main, nav, footer):focus { outline: none; }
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
	nav a, .account { text-decoration: none; color: var(--muted); white-space: nowrap; }
	.account { max-width: 14rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	nav a[aria-current='page'] { color: var(--text); font-weight: 600; }
	.in-progress {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		align-items: center;
		justify-content: center;
		padding: 0.5rem 1.25rem;
		background: var(--accent);
		color: var(--accent-contrast);
		font-weight: 600;
	}
	.in-progress img { width: 40px; height: 40px; object-fit: cover; border-radius: var(--radius); background: var(--surface); }
	.in-progress .ghost { color: var(--accent-contrast); border-color: var(--accent-contrast); }
	.in-progress .button { background: var(--accent-contrast); color: var(--accent); }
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
	.tour { padding: 0; border: none; background: none; color: var(--accent); font: inherit; text-decoration: underline; cursor: pointer; }
	.back-to-top {
		position: fixed;
		right: 1rem;
		bottom: 1rem;
		z-index: 20;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: var(--accent);
		color: var(--accent-contrast);
		box-shadow: 0 2px 8px rgb(0 0 0 / 0.25);
	}
	.bgg-badge { display: inline-block; line-height: 0; }
	.bgg-badge img { height: 44px; width: auto; }
	.account svg, .footer-locale { display: none; }

	/* Narrow screens: icons only for brand and account, language selector moves to the footer */
	@media (max-width: 1100px) {
		header { gap: 1rem; }
		.brand span, .account span, .header-locale { display: none; }
		.account svg { display: block; }
		.account { display: flex; padding: 0.35rem; }
		.footer-locale { display: block; }
	}

	/* Phones: compact top bar (logo, search, account), main links in a tab bar at the bottom */
	@media (max-width: 640px) {
		header { gap: 0.75rem; padding: 0.5rem 1rem; }
		nav {
			position: fixed;
			inset: auto 0 0 0;
			z-index: 10;
			gap: 0;
			background: var(--surface);
			border-top: 1px solid var(--border);
			padding-bottom: env(safe-area-inset-bottom);
		}
		nav a {
			flex: 1;
			min-height: 48px;
			display: flex;
			align-items: center;
			justify-content: center;
			text-align: center;
			font-size: 0.8rem;
			line-height: 1.2;
			padding: 0.25rem;
		}
		nav a[aria-current='page'] { color: var(--accent); box-shadow: inset 0 2px var(--accent); }
		.back-to-top { bottom: calc(48px + 1rem + env(safe-area-inset-bottom)); }
		/* Keep the end of the page clear of the tab bar */
		footer { padding-bottom: calc(4.5rem + env(safe-area-inset-bottom)); }
	}
</style>
