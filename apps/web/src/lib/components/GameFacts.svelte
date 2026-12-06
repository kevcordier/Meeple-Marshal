<script lang="ts">
	import { i18n, t, tn, type PluralKey } from '#lib/i18n/index.svelte.ts';
	import { tagLabel } from '#lib/tags.ts';
	import { invalidateAll } from '$app/navigation';
	import { api } from '#lib/api.ts';
	import { user } from '#lib/user.svelte.ts';
	import { formatReleased, type GameDetail } from '@meeple-marshal/shared';
	import { onDestroy } from 'svelte';

	let { game }: { game: GameDetail } = $props();

	/** Admins can sync the game with BGG again: the BGG import merges its data into the game's row */
	const isAdmin = $derived(user.account?.role === 'admin');
	let syncing = $state(false);
	let syncError = $state('');
	let timer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(timer));

	async function sync() {
		if (!game.bggId || syncing) return;
		syncing = true;
		syncError = '';
		try {
			let job = await api().startBggImport(game.bggId);
			while (job.status === 'running') {
				await new Promise((r) => (timer = setTimeout(r, 800)));
				job = await api().bggImport(job.id);
			}
			if (job.status === 'failed') syncError = t('game.facts.syncFailed', { error: job.error ?? '' });
			else await invalidateAll();
		} catch (e) {
			syncError = t('game.facts.syncFailed', { error: (e as Error).message });
		} finally {
			syncing = false;
		}
	}

	const credits = $derived(
		(
			[
				['game.facts.designers', game.designers],
				['game.facts.developers', game.developers],
				['game.facts.artists', game.artists],
				['game.facts.publishers', game.publishers]
			] as [PluralKey, string[]][]
		).filter(([, names]) => names.length)
	);

	const hasFacts = $derived(!!(game.released || credits.length || game.website || game.bggUrl));

	/** Host name shown as the link text (the full URL stays in href) */
	const websiteHost = $derived.by(() => {
		if (!game.website) return undefined;
		try {
			return new URL(game.website).hostname.replace(/^www\./, '');
		} catch {
			return game.website;
		}
	});
</script>

{#if hasFacts || game.tags.length}
	<section class="facts" aria-label={t('game.facts.title')}>
		{#if hasFacts}
			<dl>
				{#if game.released}
					<div>
						<dt>{t('game.facts.released')}</dt>
						<dd>{formatReleased(game.released, i18n.locale)}</dd>
					</div>
				{/if}
				{#each credits as [key, names] (key)}
					<div>
						<dt>{tn(key, names.length)}</dt>
						<dd>{names.join(', ')}</dd>
					</div>
				{/each}
				{#if game.website}
					<div>
						<dt>{t('game.facts.website')}</dt>
						<dd><a href={game.website} target="_blank" rel="noopener noreferrer">{websiteHost}</a></dd>
					</div>
				{/if}
				{#if game.bggUrl}
					<div>
						<dt>{t('game.facts.bgg')}</dt>
						<dd>
							<a href={game.bggUrl} target="_blank" rel="noopener noreferrer">boardgamegeek.com</a>
							{#if game.bggRank}<span class="rank">· {t('library.bggRank', { n: game.bggRank })}</span>{/if}
							{#if isAdmin && game.bggId}
								<button type="button" class="ghost sync" disabled={syncing} onclick={sync}>
									{syncing ? t('game.facts.syncing') : t('game.facts.sync')}
								</button>
							{/if}
							{#if syncError}<span class="error" role="alert">{syncError}</span>{/if}
						</dd>
					</div>
				{/if}
			</dl>
		{/if}
		{#if game.tags.length}
			<ul class="tags" aria-label={t('game.facts.tags')}>
				{#each game.tags as tag (tag)}<li>{tagLabel(tag)}</li>{/each}
			</ul>
		{/if}
	</section>
{/if}

<style>
	.facts { display: grid; gap: 0.6rem; font-size: 0.9rem; }
	dl {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 12rem), 1fr));
		gap: 0.4rem 1.25rem;
		margin: 0;
	}
	dt { color: var(--muted); font-size: 0.8rem; }
	dd { margin: 0; overflow-wrap: anywhere; }
	.rank { color: var(--muted); white-space: nowrap; }
	.sync { margin-left: 0.4rem; padding: 0.1rem 0.5rem; font-size: 0.8rem; }
	.tags { display: flex; flex-wrap: wrap; gap: 0.35rem; list-style: none; margin: 0; padding: 0; }
	.tags li {
		padding: 0.1rem 0.6rem;
		border-radius: 999px;
		border: 1px solid var(--border);
		background: var(--surface);
		font-size: 0.8rem;
	}
</style>
