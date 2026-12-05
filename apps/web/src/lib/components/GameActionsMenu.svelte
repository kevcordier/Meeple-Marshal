<script lang="ts">
	import type { Library } from '@meeple-marshal/shared';
	import { api } from '#lib/api.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { clearSession, loadSession } from '#lib/session.ts';
	import { user } from '#lib/user.svelte.ts';
	import { tick } from 'svelte';

	/**
	 * "⋮" menu of a game (game list and game page): favourite, add to / remove from My library, end the game in
	 * progress (read from the browser each time the menu opens). `id` is the game id (`LibraryItem.id`, the slug of a
	 * supported game); without it (old BGG rows) the menu has no action.
	 */
	let {
		id,
		name,
		library,
		onlibrary,
		onend
	}: {
		id?: string;
		name: string;
		library?: Library;
		onlibrary: (library: Library) => void;
		onend?: () => void;
	} = $props();

	let open = $state(false);
	let busy = $state(false);
	let error = $state('');
	/** A game of this game id is saved in the browser */
	let inProgress = $state(false);
	let root = $state<HTMLElement>();
	let toggle = $state<HTMLButtonElement>();
	/** Pixels the popup moves right when, aligned on the button's right edge, it would leave the screen on the left */
	let shift = $state(0);

	const item = $derived(id ? library?.items.find((i) => (i.slug ?? i.id) === id) : undefined);
	const favorite = $derived(!!id && !!library?.favorites.includes(id));
	const canEdit = $derived(!!id && !!user.owner && !!library);

	async function show() {
		inProgress = !!id && !!loadSession(id);
		open = true;
		error = '';
		shift = 0;
		await tick();
		shift = Math.max(0, 8 - (root?.querySelector('.popup')?.getBoundingClientRect().left ?? 8));
		root?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')?.focus();
	}

	function close(focus = false) {
		open = false;
		if (focus) toggle?.focus();
	}

	async function run(task: () => Promise<Library>) {
		busy = true;
		error = '';
		try {
			onlibrary(await task());
			close(true);
		} catch (e) {
			error = (e as Error).message;
		} finally {
			busy = false;
		}
	}

	const toggleFavorite = () => run(() => api().setFavorite(user.owner, id!, !favorite));
	const toggleOwned = () => run(() => api().setOwned(user.owner, id!, !item));

	function endGame() {
		if (!id || !confirm(t('gameMenu.confirmEnd'))) return;
		clearSession(id);
		close(true);
		onend?.();
	}

	/** Arrow keys move between the items, Escape closes the menu */
	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			e.preventDefault();
			close(true);
			return;
		}
		if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
		e.preventDefault();
		const items = [...(root?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [])];
		const at = items.indexOf(document.activeElement as HTMLElement);
		const next = (at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
		items[next]?.focus();
	}
</script>

<svelte:window
	onclick={(e) => {
		if (open && !root?.contains(e.target as Node)) close();
	}}
/>

<div class="menu" bind:this={root}>
	<button
		bind:this={toggle}
		type="button"
		class="ghost toggle"
		aria-haspopup="menu"
		aria-expanded={open}
		aria-label={t('gameMenu.open', { name })}
		title={t('gameMenu.open', { name })}
		onclick={() => (open ? close() : show())}>⋮</button
	>
	{#if open}
		<!-- svelte-ignore a11y_interactive_supports_focus -->
		<div class="popup card" style:translate={shift ? `${shift}px` : undefined} role="menu" tabindex="-1" aria-label={t('gameMenu.open', { name })} {onkeydown}>
			{#if canEdit}
				<button type="button" role="menuitem" disabled={busy} onclick={toggleFavorite}>
					{t(favorite ? 'gameMenu.removeFavorite' : 'gameMenu.addFavorite')}
				</button>
				<button
					type="button"
					role="menuitem"
					disabled={busy}
					onclick={toggleOwned}
				>
					{t(item ? 'gameMenu.removeFromLibrary' : 'gameMenu.addToLibrary')}
				</button>
			{:else if user.ready && !user.owner}
				<p class="muted note">{t('gameMenu.needUser')}</p>
			{/if}
			{#if inProgress}
				<button type="button" role="menuitem" class="danger" onclick={endGame}>{t('gameMenu.endGame')}</button>
			{/if}
			{#if error}<p class="error note" role="alert">{error}</p>{/if}
		</div>
	{/if}
</div>

<style>
	.menu {
		position: relative;
		display: inline-block;
	}
	.toggle {
		padding: 0.2rem 0.6rem;
		font-size: 1.2rem;
		line-height: 1;
	}
	.popup {
		position: absolute;
		z-index: 20;
		top: calc(100% + 4px);
		right: 0;
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		min-width: 15rem;
		max-width: min(20rem, calc(100vw - 2rem));
		padding: 0.35rem;
		box-shadow: 0 8px 24px rgb(0 0 0 / 0.15);
	}
	[role='menuitem'] {
		background: transparent;
		border-color: transparent;
		color: var(--text);
		text-align: left;
		padding: 0.4rem 0.6rem;
	}
	[role='menuitem']:not(:disabled):hover,
	[role='menuitem']:focus-visible {
		background: var(--bg);
		border-color: var(--border);
	}
	.danger {
		color: var(--danger);
	}
	.note {
		margin: 0;
		padding: 0.2rem 0.6rem;
		font-size: 0.85rem;
	}
</style>
