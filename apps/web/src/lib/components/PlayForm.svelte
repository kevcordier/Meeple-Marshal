<script lang="ts">
	import { api } from '#lib/api.ts';
	import ExpansionPicker from '#lib/components/ExpansionPicker.svelte';
	import PlayerNameField from '#lib/components/PlayerNameField.svelte';
	import { inputToIso, nowForInput } from '#lib/format.ts';
	import { knownPlayers } from '#lib/knownPlayers.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { durationMinutes, type GameSession } from '#lib/session.ts';
	import { user } from '#lib/user.svelte.ts';
	import { playerRange, type GameDetail, type Play } from '@meeple-marshal/shared';
	import { untrack } from 'svelte';

	/**
	 * Free entry of a play (without score sheet): names, optional score, winner.
	 * `from`: the game just played on the Play page, its players, expansions and timer prefill the form.
	 */
	let { game, from, onsaved }: { game: GameDetail; from?: GameSession; onsaved?: (play: Play) => void } = $props();

	const blank = (n: number, name = t('common.player', { n }), bot = false) => ({
		name,
		score: undefined as number | undefined,
		winner: false,
		bot
	});
	// Initial values only: the parent recreates the form ({#key}) when the game changes
	const played = untrack(() => from);
	let players = $state(
		played
			? played.players.map((name, i) => blank(i + 1, name, !!played.bots?.[i]))
			: Array.from({ length: Math.max(2, untrack(() => game.players.min)) }, (_, i) => blank(i + 1))
	);
	const known = knownPlayers();
	let expansions = $state<string[]>(played ? [...played.expansions] : []);
	let playedAt = $state(nowForInput());
	let duration = $state<number | undefined>(played ? durationMinutes(played, Date.now()) : undefined);
	let notes = $state('');
	let saving = $state(false);
	let error = $state('');

	async function save(e: SubmitEvent) {
		e.preventDefault();
		saving = true;
		error = '';
		try {
			const play = await api().addPlay(user.owner, {
				slug: game.slug,
				playedAt: inputToIso(playedAt),
				durationMinutes: duration || undefined,
				expansions,
				players: players.map((p) => ({
					name: p.name,
					score: typeof p.score === 'number' ? p.score : undefined,
					winner: p.winner || undefined,
					bot: p.bot || undefined
				})),
				notes: notes || undefined
			});
			players = players.map((p) => ({ ...p, score: undefined, winner: false }));
			notes = '';
			onsaved?.(play);
		} catch (err) {
			error = (err as Error).message;
		} finally {
			saving = false;
		}
	}
</script>

<form class="stack" onsubmit={save}>
	<div class="row">
		<label>{t('history.date')} <input type="datetime-local" bind:value={playedAt} required /></label>
		<label>{t('history.duration')} <input type="number" min="1" bind:value={duration} /></label>
	</div>
	<ExpansionPicker slug={game.slug} expansions={game.expansions} bind:selected={expansions} keepSelection={!!played} />
	<table>
		<thead>
			<tr>
				<th>{t('history.player')}</th>
				<th>{t('history.score')}</th>
				<th>{t('history.winner')}</th>
			</tr>
		</thead>
		<tbody>
			{#each players as p, i (i)}
				<tr>
					<td>
						<PlayerNameField
							bind:value={p.name}
							known={known.names}
							taken={players.filter((_, k) => k !== i).map((o) => o.name)}
							free={p.bot}
							label={t('score.playerName', { n: i + 1 })}
						/>
					</td>
					<td><input type="number" bind:value={p.score} aria-label="{t('history.score')}, {p.name}" /></td>
					<td><input type="checkbox" bind:checked={p.winner} aria-label="{t('history.winner')}, {p.name}" /></td>
				</tr>
			{/each}
		</tbody>
	</table>
	<div class="row">
		{#if players.length < playerRange(game, expansions).max}
			<button type="button" class="ghost" onclick={() => players.push(blank(players.length + 1))}>{t('score.addPlayer')}</button>
		{/if}
		{#if players.length > 1}
			<button type="button" class="ghost" onclick={() => players.pop()}>{t('score.removePlayer')}</button>
		{/if}
	</div>
	<p class="muted hint">{t('history.winnerHint')}</p>
	<label>{t('history.notes')} <textarea bind:value={notes} rows="2" placeholder={t('history.notesPlaceholder')}></textarea></label>
	<div class="row">
		<button type="submit" disabled={saving}>{t('history.save')}</button>
		{#if error}<span class="error" role="alert">{error}</span>{/if}
	</div>
</form>

<style>
	td input:not([type='checkbox']) { width: 100%; max-width: 12rem; }
	.hint { font-size: 0.85rem; margin: 0; }
	textarea { font: inherit; padding: 0.4rem 0.6rem; border: 1px solid var(--border); border-radius: 8px; }
</style>
