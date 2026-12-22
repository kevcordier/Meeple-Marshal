<script lang="ts">
	import { page } from '$app/state';
	import { api } from '#lib/api.ts';
	import ExpansionPicker from '#lib/components/ExpansionPicker.svelte';
	import PlayerNameField from '#lib/components/PlayerNameField.svelte';
	import { inputToIso, medal, nowForInput } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { knownPlayers } from '#lib/knownPlayers.svelte.ts';
	import { md } from '#lib/markdown.ts';
	import { clearSession, durationMinutes, loadSession, trackerTotals } from '#lib/session.ts';
	import { user } from '#lib/user.svelte.ts';
	import { playerRange, type ScoreResult } from '@meeple-marshal/shared';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const game = $derived(data.game);
	const def = $derived(game.score!);

	// A game of this title on the Play page (ended or not, whatever link led here): its players, expansions and duration
	const fromPlay = loadSession(page.data.game.slug);
	let expansions = $state<string[]>(fromPlay?.expansions ?? []);
	// Initial value only: the page is recreated when the game changes
	const initialPlayers = (n: number) =>
		Array.from({ length: n }, (_, i) => ({
			name: t('common.player', { n: i + 1 }),
			bot: false,
			values: {} as Record<string, number>
		}));
	// Live round scores of the Play page: each player's total goes into the `rounds.category` category
	const rounds = page.data.game.score?.rounds;
	const roundTotals = fromPlay?.tracker && rounds ? trackerTotals(rounds, fromPlay.tracker, fromPlay.players.length) : undefined;
	let players = $state(
		fromPlay
			? fromPlay.players.map((name, i) => ({
					name,
					bot: !!fromPlay.bots?.[i],
					values: (roundTotals && rounds ? { [rounds.category]: roundTotals[i] } : {}) as Record<string, number>
				}))
			: initialPlayers(Math.max(2, page.data.game.players.min))
	);
	const known = knownPlayers();
	let result = $state<ScoreResult>();
	let error = $state('');

	const categories = $derived(def.categories.filter((c) => !c.expansion || expansions.includes(c.expansion)));

	// Recomputed on every entry
	$effect(() => {
		const body = { players: $state.snapshot(players), expansions: [...expansions] };
		// Checked here: the API's validation message is not meant for players
		if (body.players.some((p) => !p.name.trim())) return void (error = t('score.nameRequired'));
		api()
			.score(game.slug, body)
			.then((r) => ((result = r), (error = '')))
			.catch((e) => (error = e.message));
	});

	const scoreOf = (name: string) => result?.players.find((p) => p.name === name);

	// Tie for first place: show the tiebreak rule and let the players pick the winner ('' = shared victory)
	const tied = $derived(
		players.length > 1 ? (result?.players.filter((p) => p.rank === 1).map((p) => p.name) ?? []) : []
	);
	let pickedWinner = $state('');
	const winner = $derived(tied.length > 1 && tied.includes(pickedWinner) ? pickedWinner : '');
	/** Rank shown in the total row: the other tied players move down once a winner is picked (same as the API) */
	const rankOf = (name: string) => (winner && tied.includes(name) ? (name === winner ? 1 : 2) : scoreOf(name)?.rank);

	// Saved to the history: the API computes the points again from the same values
	let playedAt = $state(nowForInput());
	let duration = $state<number | undefined>(fromPlay ? durationMinutes(fromPlay, Date.now()) : undefined);
	let notes = $state('');
	let saving = $state(false);
	let saveError = $state('');
	/** Snapshot of the sheet when saved: any change enables the button again */
	let savedSnapshot = $state('');
	const snapshot = $derived(JSON.stringify({ players, expansions, playedAt, duration, notes, winner }));
	const saved = $derived(savedSnapshot === snapshot);

	async function savePlay() {
		saving = true;
		saveError = '';
		try {
			await api().addPlay(user.owner, {
				slug: game.slug,
				playedAt: inputToIso(playedAt),
				durationMinutes: duration || undefined,
				expansions: [...expansions],
				players: $state.snapshot(players).map((p) => ({
					name: p.name,
					values: p.values,
					bot: p.bot || undefined,
					...(winner && { winner: p.name === winner })
				})),
				notes: notes || undefined
			});
			savedSnapshot = snapshot;
			if (fromPlay?.endedAt) clearSession(game.slug); // the play is in the history; a game still running is kept
		} catch (e) {
			saveError = (e as Error).message;
		} finally {
			saving = false;
		}
	}
</script>

<div class="card stack">
	<ExpansionPicker slug={game.slug} expansions={game.expansions} bind:selected={expansions} keepSelection={!!fromPlay} />
	<div class="scroll">
		<table>
			<thead>
				<tr>
					<th><span class="sr-only">{t('score.category')}</span></th>
					{#each players as player, i (i)}
						<th>
							<PlayerNameField
								bind:value={player.name}
								known={known.names}
								taken={players.filter((_, k) => k !== i).map((o) => o.name)}
								free={player.bot}
								label={t('score.playerName', { n: i + 1 })}
							/>
						</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each categories as cat (cat.id)}
					<tr>
						<th>
							{cat.label}
							{#if cat.hint}<div class="muted hint">{cat.hint}</div>{/if}
						</th>
						{#each players as player, i (i)}
							<td>
								<input type="number" inputmode="numeric" bind:value={player.values[cat.id]} aria-label="{cat.label}, {player.name}" />
								{#if cat.multiplier || cat.table}
									<span class="muted">= {scoreOf(player.name)?.breakdown[cat.id] ?? 0}</span>
								{/if}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
			<tfoot>
				<tr>
					<th>{t('score.total')}</th>
					{#each players as player, i (i)}
						{@const s = scoreOf(player.name)}
						<td><strong>{s?.total ?? 0}</strong> {medal(rankOf(player.name))}</td>
					{/each}
				</tr>
			</tfoot>
		</table>
	</div>
	<div class="row">
		{#if players.length < playerRange(game, expansions).max}
			<button class="ghost" onclick={() => players.push({ name: t('common.player', { n: players.length + 1 }), bot: false, values: {} })}>
				{t('score.addPlayer')}
			</button>
		{/if}
		{#if players.length > 1}
			<button class="ghost" onclick={() => players.pop()}>{t('score.removePlayer')}</button>
		{/if}
	</div>
	{#if error}<p class="error" role="alert">{error}</p>{/if}
	{#if tied.length > 1}
		<section class="tie stack" aria-labelledby="tie-title">
			<h2 id="tie-title">{t('score.tie.title')}</h2>
			{#if def.tiebreakRule}<div class="rule" lang={game.locale}>{@html md(def.tiebreakRule)}</div>{/if}
			<fieldset class="stack">
				<legend>{t('score.tie.who')}</legend>
				{#each tied as name (name)}
					<label class="row"><input type="radio" name="tie-winner" value={name} bind:group={pickedWinner} /> {name}</label>
				{/each}
				<label class="row"><input type="radio" name="tie-winner" value="" bind:group={pickedWinner} /> {t('score.tie.shared')}</label>
			</fieldset>
		</section>
	{/if}
	{#if def.tiebreakers?.length}
		<p class="muted">
			{t('score.tiebreakers', {
				list: def.tiebreakers.map((id) => def.categories.find((c) => c.id === id)?.label ?? id).join(t('score.then'))
			})}
		</p>
	{/if}
</div>

<section class="card stack save">
	<h2>{t('history.save')}</h2>
	{#if user.ready && !user.owner}
		<p class="muted">{@html t('history.needUserShort')}</p>
	{:else}
		<div class="row">
			<label>{t('history.date')} <input type="datetime-local" bind:value={playedAt} required /></label>
			<label>{t('history.duration')} <input type="number" min="1" bind:value={duration} /></label>
		</div>
		<label>{t('history.notes')} <textarea bind:value={notes} rows="2" placeholder={t('history.notesPlaceholder')}></textarea></label>
		<div class="row">
			<button onclick={savePlay} disabled={saving || saved || !!error || !playedAt}>
				{saved ? t('history.saved') : t('history.save')}
			</button>
			{#if saved}<a href="/games/{game.slug}/history">{t('history.see')}</a>{/if}
			{#if saveError}<span class="error" role="alert">{saveError}</span>{/if}
		</div>
	{/if}
</section>

<style>
	.save { margin-top: 1rem; }
	.save h2 { margin: 0; font-size: 1.1rem; }
	textarea { font: inherit; padding: 0.4rem 0.6rem; border: 1px solid var(--border); border-radius: 8px; }
	.scroll { overflow-x: auto; }
	.hint { font-weight: normal; font-size: 0.8rem; }
	th :global(input), th :global(select) { width: 8rem; font-weight: 600; }
	.tie { border: 1px solid var(--accent); border-radius: var(--radius); padding: 0.75rem 1rem; }
	.tie h2 { margin: 0; font-size: 1rem; }
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
	.rule :global(p) { margin: 0; }
	fieldset { border: none; padding: 0; margin: 0; }
	legend { font-weight: 600; margin-bottom: 0.25rem; }
</style>
