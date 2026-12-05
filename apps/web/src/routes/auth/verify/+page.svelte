<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { api } from '#lib/api.ts';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import { user } from '#lib/user.svelte.ts';
	import { isSafeNext } from '@meeple-marshal/shared';

	const token = $derived(page.url.searchParams.get('token') ?? '');
	const next = $derived.by(() => {
		const value = page.url.searchParams.get('next');
		return isSafeNext(value) ? value : '/library';
	});

	let busy = $state(false);
	let error = $state('');

	// The link is consumed on click only: mail scanners open links on their own
	async function signIn() {
		busy = true;
		error = '';
		try {
			user.account = await api().verifyLogin(token);
			if (user.account.locale && user.account.locale !== i18n.locale) await i18n.set(user.account.locale);
			await goto(next, { replaceState: true });
		} catch (e) {
			error = (e as Error).message;
		} finally {
			busy = false;
		}
	}
</script>

<h1>{t('auth.title')}</h1>

{#if !token}
	<p class="error" role="alert">{t('auth.noToken')} <a href="/login">{t('auth.newLink')}</a></p>
{:else}
	<p>{t('auth.confirm')}</p>
	<button type="button" disabled={busy} onclick={signIn}>{busy ? t('auth.signingIn') : t('auth.signIn')}</button>
	{#if error}
		<p class="error" role="alert">{error} <a href="/login">{t('auth.newLink')}</a></p>
	{/if}
{/if}
