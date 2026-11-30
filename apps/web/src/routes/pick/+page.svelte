<script lang="ts">
	import { api, coverUrl } from '#lib/api.ts';
	import { t, tn } from '#lib/i18n/index.svelte.ts';
	import { user } from '#lib/user.svelte.ts';
	import type { LibraryItem, PickResult } from '@ubc/shared';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let players = $state(2);
	let maxDuration = $state<number | undefined>(60);
	let count = $state(1);
	let result = $state<PickResult>();
	let error = $state('');

	/** Catalogue games that have a cover image */
	const withCover = $derived(new Set(data.catalog.filter((g) => g.hasCover).map((g) => g.slug)));
	/** The game's own cover when the item is linked to a catalogue game that has one, else the BGG thumbnail */
	const imageOf = (item: LibraryItem) =>
		item.slug && withCover.has(item.slug) ? coverUrl(item.slug) : item.thumbnail;

	async function pick(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		try {
			result = await api().pick({ username: user.name, players, maxDuration: maxDuration || undefined, count });
		} catch (err) {
			error = (err as Error).message;
		}
	}
</script>

<h1>{t('pick.title')}</h1>

{#if !user.name}
	<p>{@html t('pick.needUser')}</p>
{:else}
	<form class="row card" onsubmit={pick}>
		<label>{t('common.players')} <input type="number" min="1" max="20" bind:value={players} /></label>
		<label>{t('pick.maxDuration')} <input type="number" min="0" step="15" bind:value={maxDuration} /></label>
		<label>{t('pick.count')} <input type="number" min="1" max="10" bind:value={count} /></label>
		<button type="submit">{t('pick.submit')}</button>
	</form>
	{#if error}<p class="error">{error}</p>{/if}

	{#if result}
		<p class="muted">{tn('pick.candidates', result.candidates)}</p>
		<div class="grid">
			{#each result.picks as game (game.bggId ?? game.slug)}
				<article class="card stack">
					{#if imageOf(game)}<img src={imageOf(game)} alt={game.name} loading="lazy" width="220" height="160" />{/if}
					<strong>{game.name}</strong>
					<span class="muted">
						{#if game.minPlayers}{t('common.playersRange', { min: game.minPlayers, max: game.maxPlayers ?? game.minPlayers })}{/if}
						{#if game.playingTime} · {t('common.duration', { n: game.playingTime })}{/if}
					</span>
					{#if game.slug}<a class="button" href="/games/{game.slug}/play?players={players}">{t('pick.setUp')}</a>{/if}
				</article>
			{/each}
		</div>
	{/if}
{/if}

<style>
	img { display: block; width: 100%; height: 160px; object-fit: contain; }
</style>
