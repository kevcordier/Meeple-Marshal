<script lang="ts">
	import { page } from '$app/state';
	import { api } from '#lib/api.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { user } from '#lib/user.svelte.ts';
	import { isSafeNext } from '@meeple-marshal/shared';

	const next = $derived.by(() => {
		const value = page.url.searchParams.get('next');
		return isSafeNext(value) && !value.startsWith('/login') ? value : undefined;
	});

	let email = $state('');
	let sending = $state(false);
	let sent = $state(false);
	let error = $state('');

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		sending = true;
		error = '';
		try {
			await api().requestLoginLink(email.trim(), next);
			sent = true;
		} catch (err) {
			error = (err as Error).message;
		} finally {
			sending = false;
		}
	}
</script>

<h1>{t('auth.title')}</h1>

{#if user.account}
	<p>{t('auth.already', { email: user.account.email })} <a href="/account">{t('nav.account')}</a></p>
{:else if sent}
	<p class="card" role="status">{t('auth.sent', { email: email.trim() })}</p>
	<button type="button" class="ghost" onclick={() => (sent = false)}>{t('auth.retry')}</button>
{:else}
	<p class="muted">{t('auth.intro')}</p>
	<form class="card stack" onsubmit={submit}>
		<label>
			{t('auth.email')}
			<input type="email" autocomplete="email" required bind:value={email} placeholder={t('auth.emailPlaceholder')} />
		</label>
		<button type="submit" disabled={sending}>{sending ? t('auth.sending') : t('auth.send')}</button>
	</form>
	{#if error}<p class="error" role="alert">{error}</p>{/if}
{/if}
