<script lang="ts">
	import { api } from '#lib/api.ts';
	import GameStatsCard from '#lib/components/GameStatsCard.svelte';
	import PlayForm from '#lib/components/PlayForm.svelte';
	import PlayList from '#lib/components/PlayList.svelte';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import { user } from '#lib/user.svelte.ts';
	import type { GameStats, Play } from '@ubc/shared';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const game = $derived(data.game);

	let plays = $state<Play[]>([]);
	let stats = $state<GameStats>();
	let loaded = $state(false);
	let error = $state('');

	async function load(slug: string) {
		try {
			const [p, s] = await Promise.all([api().plays(user.name, { game: slug }), api().playStats(user.name, slug)]);
			plays = p;
			stats = s[0];
			error = '';
		} catch (e) {
			error = (e as Error).message;
		} finally {
			loaded = true;
		}
	}

	$effect(() => {
		void i18n.locale;
		if (user.name) load(game.slug);
	});
</script>

{#if !user.name}
	<p>{@html t('history.needUser')}</p>
{:else}
	<!-- Sans feuille de score, ce formulaire est le seul moyen de noter une partie : ouvert d'office au début -->
	<details class="card" open={loaded && !plays.length && !game.score}>
		<summary><strong>{t('history.add')}</strong></summary>
		{#if game.score}
			<p class="muted">{@html t('history.useSheet', { href: `/games/${game.slug}/score` })}</p>
		{/if}
		{#key game.slug}<PlayForm {game} onsaved={() => load(game.slug)} />{/key}
	</details>

	{#if error}
		<p class="error">{error}</p>
	{:else if loaded && !plays.length}
		<p class="muted">{t('history.empty')}</p>
	{:else if loaded}
		{#if stats}<GameStatsCard {stats} />{/if}
		<h2>{t('history.recent')}</h2>
		<PlayList {plays} ondelete={() => load(game.slug)} />
	{/if}
{/if}

<style>
	details { margin-bottom: 1rem; }
	summary { cursor: pointer; }
	details[open] summary { margin-bottom: 0.75rem; }
</style>
