<script lang="ts">
	import { api } from '#lib/api.ts';
	import { formatDateTime, formatMinutes, medal } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { user } from '#lib/user.svelte.ts';
	import type { Play } from '@meeple-marshal/shared';

	let {
		plays,
		showGame = false,
		ondelete
	}: { plays: Play[]; showGame?: boolean; ondelete?: (id: string) => void } = $props();

	let error = $state('');

	async function remove(play: Play) {
		if (!confirm(t('history.confirmDelete', { date: formatDateTime(play.playedAt) }))) return;
		try {
			await api().deletePlay(user.owner, play.id);
			error = '';
			ondelete?.(play.id);
		} catch (e) {
			error = (e as Error).message;
		}
	}

	// Best rank first; players without rank keep the entry order
	const ordered = (play: Play) =>
		play.players
			.map((p, i) => ({ ...p, i }))
			.sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || a.i - b.i);
</script>

{#if error}<p class="error" role="alert">{error}</p>{/if}
<ul class="stack">
	{#each plays as play (play.id)}
		<li class="card stack">
			<div class="row head">
				<div>
					{#if showGame}<a href="/games/{play.slug}/history"><strong>{play.gameName}</strong></a> ·{/if}
					<span>{formatDateTime(play.playedAt)}</span>
					{#if play.durationMinutes}<span class="muted"> · {formatMinutes(play.durationMinutes)}</span>{/if}
					{#if play.expansionNames.length}<div class="muted">+ {play.expansionNames.join(', ')}</div>{/if}
				</div>
				<button class="ghost small" onclick={() => remove(play)}>{t('history.delete')}</button>
			</div>
			<ol class="players">
				{#each ordered(play) as p (p.name)}
					<li class:winner={p.winner}>
						<span>{p.winner ? '🏆' : medal(p.rank)}</span>
						<span>{p.name}</span>
						{#if p.score !== undefined}<strong>{p.score}</strong>{/if}
					</li>
				{/each}
			</ol>
			{#if play.notes}<p class="notes">{play.notes}</p>{/if}
		</li>
	{/each}
</ul>

<style>
	ul { list-style: none; padding: 0; margin: 0; }
	.head { justify-content: space-between; align-items: flex-start; }
	.small { padding: 0.2rem 0.6rem; font-size: 0.85rem; }
	.players { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 0.4rem 1rem; }
	.players li { display: flex; gap: 0.35rem; align-items: baseline; }
	.players li.winner span:nth-child(2) { font-weight: 600; }
	.notes { margin: 0; white-space: pre-line; font-style: italic; }
</style>
