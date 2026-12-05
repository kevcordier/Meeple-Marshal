<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { api } from '#lib/api.ts';
	import GameStatsCard from '#lib/components/GameStatsCard.svelte';
	import PlayForm from '#lib/components/PlayForm.svelte';
	import PlayList from '#lib/components/PlayList.svelte';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import { clearSession, loadSession } from '#lib/session.ts';
	import { user } from '#lib/user.svelte.ts';
	import type { GameStats, Play } from '@meeple-marshal/shared';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const game = $derived(data.game);
	/** Arrival from the Play page (game without score sheet): the ended game prefills the form */
	let fromPlay = $state(
		page.url.searchParams.get('from') === 'play' ? loadSession(page.data.game.slug) : undefined
	);

	function saved() {
		if (fromPlay) {
			clearSession(game.slug); // the game is in the history now
			fromPlay = undefined;
			// Drop `?from=play`: the header reads the session again and offers a new game
			goto(page.url.pathname, { replaceState: true, reset: false });
		}
		load(game.slug);
	}

	let plays = $state<Play[]>([]);
	let stats = $state<GameStats>();
	let loaded = $state(false);
	let error = $state('');

	async function load(slug: string) {
		try {
			const [p, s] = await Promise.all([api().plays(user.owner, { game: slug }), api().playStats(user.owner, slug)]);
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
		if (user.owner) load(game.slug);
	});
</script>

{#if user.ready && !user.owner}
	<p>{@html t('history.needUser')}</p>
{:else}
	<!-- Without a score sheet, this form is the only way to record a play: open from the start -->
	<details class="card" open={!!fromPlay || (loaded && !plays.length && !game.score)}>
		<summary><strong>{t('history.add')}</strong></summary>
		{#if game.score}
			<p class="muted">{@html t('history.useSheet', { href: `/games/${game.slug}/score` })}</p>
		{/if}
		{#key game.slug}<PlayForm {game} from={fromPlay} onsaved={saved} />{/key}
	</details>

	{#if error}
		<p class="error" role="alert">{error}</p>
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
