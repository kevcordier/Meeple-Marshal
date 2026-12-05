<script lang="ts">
	import { api } from '#lib/api.ts';
	import GameStatsCard from '#lib/components/GameStatsCard.svelte';
	import PlayList from '#lib/components/PlayList.svelte';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import { user } from '#lib/user.svelte.ts';
	import type { GameStats, Play } from '@meeple-marshal/shared';

	let plays = $state<Play[]>([]);
	let stats = $state<GameStats[]>([]);
	let loaded = $state(false);
	let error = $state('');

	async function load() {
		try {
			[plays, stats] = await Promise.all([api().plays(user.owner, { limit: 50 }), api().playStats(user.owner)]);
			error = '';
		} catch (e) {
			error = (e as Error).message;
		} finally {
			loaded = true;
		}
	}

	// Reloads when the username or the language (game names) changes
	$effect(() => {
		void i18n.locale;
		if (user.owner) load();
	});
</script>

<h1>{t('history.title')}</h1>

{#if user.ready && !user.owner}
	<p>{@html t('history.needUser')}</p>
{:else if error}
	<p class="error" role="alert">{error}</p>
{:else if loaded && !plays.length}
	<p class="muted">{t('history.empty')}</p>
{:else if loaded}
	<h2>{t('history.byGame')}</h2>
	<div class="grid wide">
		{#each stats as s (s.slug)}
			<GameStatsCard stats={s} showGame />
		{/each}
	</div>
	<h2>{t('history.recent')}</h2>
	<PlayList {plays} showGame ondelete={load} />
{/if}

<style>
	.wide { grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); }
</style>
