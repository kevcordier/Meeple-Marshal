<script lang="ts">
	import { api } from '#lib/api.ts';
	import GameSuggestions, { optionId } from '#lib/components/GameSuggestions.svelte';
	import { allGameSuggestions, requestGameUrl, suggest, type GameSuggestion } from '#lib/game-search.ts';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import type { LibraryItem, Locale } from '@meeple-marshal/shared';
	import { goto } from '$app/navigation';
	import { tick } from 'svelte';

	/**
	 * Global game search: Ctrl+K / Cmd+K (or the header button) opens a dialog with an autocomplete
	 * over every game: the games supported by the app and the other games known from BGG (imported or synced by any
	 * user, expansions included). Enter or a click opens the game page.
	 */

	const LIST_ID = 'global-search-list';

	let dialog = $state<HTMLDialogElement>();
	let input = $state<HTMLInputElement>();
	let query = $state('');
	let active = $state(0);
	let games = $state<GameSuggestion[]>();
	/** Popularity scores of the week, by game id: the most popular games come first */
	let popularity = $state(new Map<string, number>());
	let loadedLocale: Locale | undefined;
	let loading = $state(false);
	let error = $state('');

	/** Shortcut label shown in the header button */
	let isMac = $state(false);
	$effect(() => {
		isMac = /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
	});

	const results = $derived(games ? suggest(games, query, i18n.locale, 8, popularity) : []);

	$effect(() => {
		// Keep the highlighted option inside the list when the results change
		if (active >= results.length) active = Math.max(0, results.length - 1);
	});

	async function load() {
		if (loadedLocale === i18n.locale && games) return;
		loading = true;
		error = '';
		try {
			const [catalog, bggGames, scores] = await Promise.all([
				api().games(),
				// The BGG games and the popularity are a bonus: the search still works on the catalogue without them
				api()
					.bggGames()
					.catch(() => [] as LibraryItem[]),
				api()
					.popularity('week')
					.then((res) => res.entries)
					.catch(() => [])
			]);
			games = allGameSuggestions(catalog, bggGames);
			popularity = new Map(scores.map((e) => [e.id, e.score]));
			loadedLocale = i18n.locale;
		} catch (e) {
			error = (e as Error).message;
		} finally {
			loading = false;
		}
	}

	async function open() {
		if (!dialog || dialog.open) return;
		query = '';
		active = 0;
		dialog.showModal();
		await tick();
		input?.focus();
		load();
	}

	function close() {
		dialog?.close();
	}

	async function select(game: GameSuggestion | undefined) {
		if (!game) return;
		close();
		await goto(game.href);
	}

	function onWindowKeydown(e: KeyboardEvent) {
		if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
			e.preventDefault();
			if (dialog?.open) close();
			else open();
		}
	}

	function onInputKeydown(e: KeyboardEvent) {
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			if (results.length) active = (active + 1) % results.length;
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			if (results.length) active = (active - 1 + results.length) % results.length;
		} else if (e.key === 'Enter') {
			e.preventDefault();
			select(results[active]);
		}
	}

	/** A click on the backdrop (outside the panel) closes the dialog */
	function onDialogClick(e: MouseEvent) {
		if (e.target === dialog) close();
	}
</script>

<svelte:window onkeydown={onWindowKeydown} />

<button type="button" id="search" class="trigger ghost" onclick={open} aria-keyshortcuts="Control+K Meta+K">
	<span aria-hidden="true">🔍</span>
	<span class="label">{t('search.open')}</span>
	<kbd>{isMac ? '⌘' : 'Ctrl'} K</kbd>
</button>

<dialog bind:this={dialog} onclick={onDialogClick} aria-label={t('search.open')}>
	<div class="panel">
		<input
			bind:this={input}
			bind:value={query}
			oninput={() => (active = 0)}
			onkeydown={onInputKeydown}
			type="search"
			role="combobox"
			autocomplete="off"
			spellcheck="false"
			placeholder={t('search.placeholder')}
			aria-label={t('search.placeholder')}
			aria-expanded={results.length > 0}
			aria-controls={LIST_ID}
			aria-autocomplete="list"
			aria-activedescendant={results.length ? optionId(LIST_ID, active) : undefined}
		/>

		{#if error}
			<p class="error status" role="alert">{error}</p>
		{:else if loading && !games}
			<p class="muted status">{t('search.loading')}</p>
		{:else if games && results.length === 0}
			<p class="muted status">{t('search.noResults', { query: query.trim() })}</p>
			{#if query.trim()}
				<p class="status">
					<a href={requestGameUrl(query.trim())} target="_blank" rel="noopener">{t('search.requestGame')}</a>
				</p>
			{/if}
		{/if}

		<GameSuggestions id={LIST_ID} label={t('search.open')} suggestions={results} bind:active onselect={select} />

		<p class="hint muted">{t('search.hint')}</p>
	</div>
</dialog>

<style>
	.trigger {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.3rem 0.6rem;
		border-color: var(--border);
		color: var(--muted);
	}
	kbd {
		font: inherit;
		font-size: 0.75rem;
		padding: 0 0.35rem;
		border: 1px solid var(--border);
		border-radius: 4px;
		background: var(--bg);
	}
	@media (max-width: 640px) {
		.trigger kbd { display: none; }
	}
	@media (max-width: 1100px) {
		/* visually hidden, still the button's accessible name */
		.trigger .label {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip: rect(0 0 0 0);
			white-space: nowrap;
		}
	}

	dialog {
		width: min(560px, calc(100vw - 2rem));
		margin: 12vh auto auto;
		padding: 0;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--text);
		box-shadow: 0 12px 40px rgb(0 0 0 / 0.2);
	}
	dialog::backdrop { background: rgb(0 0 0 / 0.35); }
	.panel { display: grid; gap: 0.5rem; padding: 0.75rem; }
	input { width: 100%; font-size: 1.05rem; padding: 0.6rem 0.75rem; }
	.status { margin: 0.25rem 0.25rem 0; }
	.hint { margin: 0; font-size: 0.8rem; text-align: right; }
</style>
