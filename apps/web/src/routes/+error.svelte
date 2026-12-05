<script lang="ts">
	import { page } from '$app/state';
	import { t } from '#lib/i18n/index.svelte.ts';

	// 5xx: our bug, whatever the message says (SvelteKit already hides unexpected errors behind "Internal Error")
	const bug = $derived(page.status >= 500);
	const title = $derived(
		bug ? t('errors.bug') : page.status === 404 ? t('errors.notFound') : t('errors.http', { status: page.status })
	);
	const text = $derived(
		bug ? t('errors.bugText') : page.status === 404 ? t('errors.notFoundText') : (page.error?.message ?? '')
	);
</script>

<svelte:head><title>{title}</title><meta name="robots" content="noindex" /></svelte:head>

<section class="card stack oops">
	<div class="boot" aria-hidden="true">{bug ? '🥾🐛' : '🧭'}</div>
	<h1>{title}</h1>
	<p class="muted">{text}</p>
	<p class="muted">{t('errors.http', { status: page.status })}</p>
	<div class="row">
		{#if bug}<button onclick={() => location.reload()}>{t('errors.retry')}</button>{/if}
		<a href="/">{t('errors.home')}</a>
	</div>
</section>

<style>
	.oops { max-width: 36rem; margin: 3rem auto; text-align: center; justify-items: center; }
	.boot { font-size: 3.5rem; line-height: 1; }
</style>
