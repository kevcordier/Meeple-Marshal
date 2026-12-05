<script lang="ts">
	import { api } from '#lib/api.ts';
	import GameSuggestions, { optionId } from '#lib/components/GameSuggestions.svelte';
	import { allGameSuggestions, requestGameUrl, suggest, type GameSuggestion } from '#lib/game-search.ts';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import { user } from '#lib/user.svelte.ts';
	import { GAME_RELATION_TYPES, type LibraryItem, type Locale, type RelatedGame } from '@meeple-marshal/shared';
	import { tick } from 'svelte';

	/**
	 * Related games of a game page. Admins also get a "+" button opening a form to relate this game to another one
	 * (autocomplete over every game, relation type and direction).
	 */
	let {
		gameId,
		relations
	}: {
		/** Game id of the shown game (`/games/<id>`) */
		gameId: string;
		/** Relations as returned by the API: already sorted by type, direction, year and name */
		relations: RelatedGame[];
	} = $props();

	const isAdmin = $derived(user.account?.role === 'admin');

	/** Relations returned by the API after an addition, for this game only (dropped when navigating to another one) */
	let saved = $state<{ gameId: string; relations: RelatedGame[] }>();
	const list = $derived(saved?.gameId === gameId ? saved.relations : relations);

	/** One group per relation type and direction, in the API order */
	const groups = $derived.by(() => {
		const map = new Map<string, { type: RelatedGame['type']; reverse: boolean; games: RelatedGame[] }>();
		for (const r of list) {
			const key = `${r.type}:${r.reverse}`;
			const group = map.get(key) ?? { type: r.type, reverse: r.reverse, games: [] };
			group.games.push(r);
			map.set(key, group);
		}
		return [...map.values()];
	});

	const label = (type: RelatedGame['type'], reverse: boolean) =>
		reverse ? t(`game.relations.${type}.reverse`) : t(`game.relations.${type}`);

	/** Relation choices of the form: each type, both ways */
	const choices = GAME_RELATION_TYPES.flatMap((type) => [false, true].map((reverse) => ({ type, reverse })));

	const LIST_ID = 'relation-game-list';
	let open = $state(false);
	let input = $state<HTMLInputElement>();
	let query = $state('');
	let active = $state(0);
	let selected = $state<GameSuggestion>();
	let choice = $state(0);
	let games = $state<GameSuggestion[]>();
	let loadedLocale: Locale | undefined;
	let loadError = $state('');
	let submitting = $state(false);
	let error = $state('');

	/** Games that can be related: with a game id, other than this one */
	const candidates = $derived((games ?? []).filter((g) => g.id && g.id !== gameId));
	const results = $derived(
		!selected && query.trim() ? suggest(candidates, query, i18n.locale) : ([] as GameSuggestion[])
	);

	$effect(() => {
		if (active >= results.length) active = Math.max(0, results.length - 1);
	});

	// Another game page: close the form
	$effect(() => {
		void gameId;
		open = false;
	});

	async function load() {
		if (loadedLocale === i18n.locale && games) return;
		loadError = '';
		try {
			const [catalog, bggGames] = await Promise.all([
				api().games(),
				api()
					.bggGames()
					.catch(() => [] as LibraryItem[])
			]);
			games = allGameSuggestions(catalog, bggGames);
			loadedLocale = i18n.locale;
		} catch (e) {
			loadError = (e as Error).message;
		}
	}

	async function toggle() {
		open = !open;
		if (!open) return;
		reset();
		await tick();
		input?.focus();
		load();
	}

	function reset() {
		query = '';
		selected = undefined;
		active = 0;
		error = '';
	}

	function pick(game: GameSuggestion | undefined) {
		if (!game) return;
		selected = game;
		query = game.name;
	}

	function onInput() {
		selected = undefined;
		active = 0;
	}

	function onKeydown(e: KeyboardEvent) {
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			if (results.length) active = (active + 1) % results.length;
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			if (results.length) active = (active - 1 + results.length) % results.length;
		} else if (e.key === 'Enter' && results.length) {
			// Enter picks the highlighted game instead of submitting the form
			e.preventDefault();
			pick(results[active]);
		} else if (e.key === 'Escape' && results.length) {
			e.preventDefault();
			query = '';
		}
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!selected?.id || submitting) return;
		submitting = true;
		error = '';
		try {
			const { type, reverse } = choices[choice];
			saved = { gameId, relations: await api().addRelation(gameId, { relatedId: selected.id, type, reverse }) };
			open = false;
		} catch (err) {
			error = (err as Error).message;
		} finally {
			submitting = false;
		}
	}
</script>

{#if list.length || isAdmin}
	<section class="card relations" aria-labelledby="relations-title">
		<div class="head">
			<h2 id="relations-title">{t('game.relations.title')}</h2>
			{#if isAdmin}
				<button
					type="button"
					class="ghost add"
					onclick={toggle}
					aria-expanded={open}
					aria-controls="relation-form"
					aria-label={t('game.relations.add')}
					title={t('game.relations.add')}>{open ? '−' : '+'}</button
				>
			{/if}
		</div>

		{#if isAdmin && open}
			<form id="relation-form" class="form" onsubmit={submit}>
				<label class="game-field">
					{t('game.relations.form.game')}
					<input
						bind:this={input}
						bind:value={query}
						oninput={onInput}
						onkeydown={onKeydown}
						type="search"
						role="combobox"
						autocomplete="off"
						spellcheck="false"
						required
						placeholder={t('game.relations.form.search')}
						aria-expanded={results.length > 0}
						aria-controls={LIST_ID}
						aria-autocomplete="list"
						aria-activedescendant={results.length ? optionId(LIST_ID, active) : undefined}
					/>
				</label>
				{#if loadError}
					<p class="error" role="alert">{loadError}</p>
				{:else if !games && query.trim()}
					<p class="muted">{t('search.loading')}</p>
				{:else if games && query.trim() && !selected && !results.length}
					<p class="muted">{t('search.noResults', { query: query.trim() })}</p>
					<p>
						<a href={requestGameUrl(query.trim())} target="_blank" rel="noopener">{t('search.requestGame')}</a>
					</p>
				{/if}
				{#if results.length}
					<div class="suggestions">
						<GameSuggestions
							id={LIST_ID}
							label={t('game.relations.form.game')}
							suggestions={results}
							bind:active
							onselect={pick}
						/>
					</div>
				{/if}

				<label>
					{t('game.relations.form.type')}
					<select bind:value={choice}>
						{#each choices as c, i (i)}
							<option value={i}>{t(`game.relations.option.${c.type}${c.reverse ? '.reverse' : ''}`)}</option>
						{/each}
					</select>
				</label>

				{#if error}<p class="error" role="alert">{error}</p>{/if}

				<div class="row">
					<button type="submit" disabled={!selected || submitting}>{t('game.relations.form.submit')}</button>
					<button type="button" class="ghost" onclick={() => (open = false)}>{t('game.relations.form.cancel')}</button>
				</div>
			</form>
		{/if}

		{#if !list.length}
			<p class="muted empty">{t('game.relations.empty')}</p>
		{/if}
		{#each groups as group (`${group.type}:${group.reverse}`)}
			<h3>{label(group.type, group.reverse)}</h3>
			<ul>
				{#each group.games as game (game.id)}
					<li>
						{#if game.thumbnail}
							<img src={game.thumbnail} alt="" loading="lazy" width="48" height="48" />
						{:else}
							<span class="placeholder" aria-hidden="true"></span>
						{/if}
						<span class="name">
							<a href="/games/{encodeURIComponent(game.id)}">{game.name}</a>
							{#if game.year}<span class="muted">({game.year})</span>{/if}
						</span>
					</li>
				{/each}
			</ul>
		{/each}
	</section>
{/if}

<style>
	.relations { margin-top: 1rem; }
	.head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin: 0 0 0.75rem; }
	h2 { margin: 0; font-size: 1.15rem; }
	.add {
		width: 2rem;
		height: 2rem;
		padding: 0;
		font-size: 1.2rem;
		line-height: 1;
		display: inline-grid;
		place-items: center;
	}
	.form {
		display: grid;
		gap: 0.6rem;
		margin-bottom: 1rem;
		padding: 0.75rem;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--bg);
	}
	.form input, .form select { width: 100%; }
	.form p { margin: 0; }
	.suggestions {
		max-height: 18rem;
		overflow-y: auto;
		padding: 0.25rem;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	.empty { margin: 0; }
	h3 { margin: 0.75rem 0 0.5rem; font-size: 0.95rem; }
	.head + h3 { margin-top: 0; }
	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr));
		gap: 0.6rem 1rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li { display: flex; align-items: center; gap: 0.6rem; min-width: 0; }
	img, .placeholder {
		flex: none;
		width: 48px;
		height: 48px;
		object-fit: contain;
		border-radius: var(--radius);
		background: var(--surface);
	}
	.name { overflow-wrap: anywhere; }
</style>
