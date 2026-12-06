<script lang="ts">
	import { formatDate, formatMinutes } from '#lib/format.ts';
	import { t, tn } from '#lib/i18n/index.svelte.ts';
	import type { GameStats } from '@meeple-marshal/shared';

	let { stats, showGame = false }: { stats: GameStats; showGame?: boolean } = $props();
	const hasScores = $derived(stats.players.some((p) => p.bestScore !== undefined));
</script>

<article class="card stack">
	<div>
		{#if showGame}<a href="/games/{stats.slug}/history"><strong>{stats.gameName}</strong></a>{/if}
		<div class="muted">
			{tn('history.plays', stats.plays)} · {t('history.lastPlayed', { date: formatDate(stats.lastPlayedAt) })}
			{#if stats.totalMinutes}· {t('history.totalTime', { time: formatMinutes(stats.totalMinutes) })}{/if}
		</div>
		{#if stats.highScore}
			<div>
				🏆 {t('history.highScore', {
					score: stats.highScore.score,
					name: stats.highScore.bot ? t('history.bots') : stats.highScore.name,
					date: formatDate(stats.highScore.playedAt)
				})}
			</div>
		{/if}
	</div>
	<div class="scroll">
		<table>
			<thead>
				<tr>
					<th>{t('history.player')}</th>
					<th class="num">{t('history.playsCol')}</th>
					<th class="num">{t('history.wins')}</th>
					{#if hasScores}
						<th class="num">{t('history.best')}</th>
						<th class="num">{t('history.average')}</th>
					{/if}
				</tr>
			</thead>
			<tbody>
				{#each stats.players as p (p.bot ? '\0bot' : p.name)}
					<tr>
						<td>{p.bot ? t('history.bots') : p.name}</td>
						<td class="num">{p.plays}</td>
						<td class="num">{p.wins}</td>
						{#if hasScores}
							<td class="num">{p.bestScore ?? '–'}</td>
							<td class="num">{p.averageScore ?? '–'}</td>
						{/if}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</article>

<style>
	.scroll { overflow-x: auto; }
	.num { text-align: right; }
</style>
