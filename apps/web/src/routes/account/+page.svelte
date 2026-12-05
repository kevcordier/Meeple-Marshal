<script lang="ts">
	import { goto } from '$app/navigation';
	import { api } from '#lib/api.ts';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import { user } from '#lib/user.svelte.ts';

	let bggUsername = $state('');
	let saving = $state(false);
	let message = $state('');
	let error = $state('');

	// Fill the field once the account is known
	let filled = false;
	$effect(() => {
		if (user.account && !filled) {
			filled = true;
			bggUsername = user.account.bggUsername ?? '';
		}
	});

	async function act(task: () => Promise<unknown>, done?: string) {
		saving = true;
		error = '';
		message = '';
		try {
			await task();
			if (done) message = done;
		} catch (e) {
			error = (e as Error).message;
		} finally {
			saving = false;
		}
	}

	function linkBgg(e: SubmitEvent) {
		e.preventDefault();
		const name = bggUsername.trim();
		act(async () => {
			await user.update({ bggUsername: name || null });
			// The anonymous username of this browser is now part of the account
			if (name && name.toLowerCase() === user.name.toLowerCase()) user.set('');
		}, t(name ? 'account.linked' : 'account.unlinked'));
	}

	function signOut() {
		act(async () => {
			await user.signOut();
			await goto('/');
		});
	}

	function deleteAccount() {
		if (!confirm(t('account.deleteConfirm'))) return;
		act(async () => {
			await api().deleteMe();
			user.account = null;
			await goto('/');
		});
	}
</script>

<h1>{t('account.title')}</h1>

{#if user.ready && !user.account}
	<p>{t('account.signedOut')} <a href="/login?next=/account">{t('nav.signIn')}</a></p>
{:else if user.account}
	<section class="card stack">
		<p>{t('account.email')} <strong>{user.account.email}</strong></p>
		<p class="muted">
			{t('account.since', { date: new Date(user.account.createdAt).toLocaleDateString(i18n.locale) })}
		</p>
	</section>

	<form class="card stack" onsubmit={linkBgg}>
		<h2>{t('account.bggTitle')}</h2>
		<p class="muted">{t('account.bggHelp')}</p>
		<label>
			{t('library.username')}
			<input bind:value={bggUsername} placeholder={t('library.usernamePlaceholder')} maxlength="64" />
		</label>
		<button type="submit" disabled={saving}>{t('account.save')}</button>
	</form>

	{#if message}<p class="card" role="status">{message}</p>{/if}
	{#if error}<p class="error" role="alert">{error}</p>{/if}

	<section class="row">
		<button type="button" class="ghost" disabled={saving} onclick={signOut}>{t('account.signOut')}</button>
		<button type="button" class="ghost danger" disabled={saving} onclick={deleteAccount}>{t('account.delete')}</button>
	</section>
	<p class="muted">{t('account.deleteHelp')}</p>
{/if}

<style>
	.danger { color: var(--danger); }
</style>
