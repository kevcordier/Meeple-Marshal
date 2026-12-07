<script lang="ts">
	import { colorStyle } from '#lib/colors.ts';
	import { medal } from '#lib/format.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { md } from '#lib/markdown.ts';
	import { trackerTotals, type RoundTracker } from '#lib/session.ts';
	import {
		isFieldOn,
		rankTotals,
		roundScore,
		targetReached,
		type GameDetail,
		type RoundField,
		type RoundInput,
		type RoundPickField
	} from '@meeple-marshal/shared';

	/**
	 * Live round scores (`score.yml` → `rounds`): one column per player, one row per round. Each player's round is
	 * entered with the game's calculator (or a plain number), totals add up, and the game ends at the end of the round
	 * in which a total reaches the target.
	 */
	let {
		game,
		players,
		colors,
		chosenTarget,
		tracker = $bindable(),
		readonly = false,
		onround,
		onundo,
		onfinish
	}: {
		game: GameDetail;
		players: string[];
		colors?: string[];
		/** Target picked in the new-game form (session); absent = `rounds.target` */
		chosenTarget?: number;
		tracker: RoundTracker;
		/** Game ended (timer stopped): scores are shown, not edited */
		readonly?: boolean;
		/** A round was completed */
		onround: () => void;
		/** The last round was reopened for editing */
		onundo: () => void;
		/** Record the play (end of the game) */
		onfinish: () => void;
	} = $props();

	const score = $derived(game.score!);
	const def = $derived(score.rounds!);
	const fields = $derived(def.calculator ?? []);
	const target = $derived(chosenTarget ?? def.target);

	const totals = $derived(trackerTotals(def, tracker, players.length));
	const draftScores = $derived(players.map((_, i) => roundScore(def, tracker.draft[i] ?? {})));
	const projected = $derived(totals.map((total, i) => total + draftScores[i]));
	const ranks = $derived(rankTotals(totals, score.lowestWins));
	const roundNo = $derived(tracker.rounds.length + 1);

	/** Target reached at the end of a round, unless the players chose to play on after it */
	const over = $derived(targetReached(totals, target) && tracker.rounds.length !== tracker.continued);
	/** Someone reaches the target with the round being entered */
	const reachers = $derived(target === undefined ? [] : players.filter((_, i) => projected[i] >= target));
	const lastRound = $derived(!over && reachers.length > 0);
	const leaders = $derived(players.filter((_, i) => ranks[i] === 1));
	const ranking = $derived(players.map((name, i) => ({ name, i })).sort((a, b) => ranks[a.i] - ranks[b.i]));

	let selected = $state<number | undefined>();
	const input = $derived(selected === undefined ? undefined : tracker.draft[selected]);

	const isEmpty = (x: RoundInput | undefined) =>
		!x ||
		(x.points === undefined &&
			!x.checked?.length &&
			!Object.values(x.picks ?? {}).some((p) => p.length) &&
			!Object.values(x.numbers ?? {}).length);

	/** Immutable update of the selected player's draft (keeps the session state proxies simple) */
	function update(change: (x: RoundInput) => RoundInput) {
		if (selected === undefined) return;
		tracker.draft[selected] = change($state.snapshot(tracker.draft[selected]) ?? {});
	}

	function pick(field: RoundPickField, value: number) {
		update((x) => {
			const list = x.picks?.[field.id] ?? [];
			const next = field.unique && list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
			return { ...x, picks: { ...x.picks, [field.id]: next } };
		});
	}

	const unpick = (field: RoundPickField) =>
		update((x) => ({ ...x, picks: { ...x.picks, [field.id]: (x.picks?.[field.id] ?? []).slice(0, -1) } }));

	function toggle(field: RoundField) {
		update((x) => {
			const checked = x.checked ?? [];
			return { ...x, checked: checked.includes(field.id) ? checked.filter((c) => c !== field.id) : [...checked, field.id] };
		});
	}

	function setNumber(field: RoundField, raw: string) {
		update((x) => {
			const numbers = { ...x.numbers };
			if (raw === '' || Number.isNaN(Number(raw))) delete numbers[field.id];
			else numbers[field.id] = Number(raw);
			return { ...x, numbers };
		});
	}

	function setPoints(i: number, raw: string) {
		tracker.draft[i] = raw === '' || Number.isNaN(Number(raw)) ? {} : { points: Number(raw) };
	}

	const autoOn = (field: RoundField, x: RoundInput) =>
		field.type === 'bonus' && !!field.autoWhen && (x.picks?.[field.autoWhen.field]?.length ?? 0) >= field.autoWhen.count;
	const zeroOn = $derived(!!input && fields.some((f) => f.type === 'zero' && isFieldOn(f, input)));
	const fieldPoints = (field: RoundPickField, x: RoundInput) => (x.picks?.[field.id] ?? []).reduce((a, b) => a + b, 0);

	function nextPlayer() {
		if (selected === undefined) return;
		selected = selected + 1 < players.length ? selected + 1 : undefined;
	}

	function endRound() {
		tracker.rounds = [...tracker.rounds, $state.snapshot(tracker.draft).map((x) => x ?? {})];
		tracker.draft = players.map(() => ({}));
		selected = undefined;
		onround();
	}

	function undoRound() {
		const last = tracker.rounds.at(-1);
		if (!last) return;
		if (tracker.draft.some((x) => !isEmpty(x)) && !confirm(t('tracker.confirmUndo'))) return;
		tracker.draft = players.map((_, i) => last[i] ?? {});
		tracker.rounds = tracker.rounds.slice(0, -1);
		if (tracker.continued !== undefined && tracker.rounds.length < tracker.continued) tracker.continued = undefined;
		selected = undefined;
		onundo();
	}

	const playOn = () => (tracker.continued = tracker.rounds.length);
</script>

<section class="card stack tracker" aria-labelledby="tracker-title">
	<div class="row between">
		<h2 id="tracker-title">{t('tracker.title')}</h2>
		{#if target !== undefined}<span class="muted">{t('tracker.target', { target })}</span>{/if}
	</div>

	{#if lastRound && !readonly}
		<p class="flag" role="status">{t('tracker.lastRound', { names: reachers.join(', '), target: target ?? '' })}</p>
	{/if}

	<div class="scroll">
		<table>
			<thead>
				<tr>
					<th scope="col" class="muted">{t('tracker.roundCol')}</th>
					{#each players as name, i (i)}
						<th scope="col"><span class="dot" style={colorStyle(colors?.[i])}></span>{name}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each tracker.rounds as round, r (r)}
					<tr>
						<th scope="row" class="muted">{r + 1}</th>
						{#each players as _, i (i)}<td>{roundScore(def, round[i] ?? {})}</td>{/each}
					</tr>
				{/each}
				{#if !over && !readonly}
					<tr class="current">
						<th scope="row">{roundNo}</th>
						{#each players as name, i (i)}
							<td>
								{#if fields.length}
									<button
										class="cell"
										class:ghost={selected !== i}
										aria-pressed={selected === i}
										aria-label={t('tracker.scoreOf', { name })}
										onclick={() => (selected = selected === i ? undefined : i)}
									>
										{isEmpty(tracker.draft[i]) ? '…' : draftScores[i]}
									</button>
								{:else}
									<input
										type="number"
										inputmode="numeric"
										value={tracker.draft[i]?.points ?? ''}
										oninput={(e) => setPoints(i, e.currentTarget.value)}
										aria-label={t('tracker.pointsOf', { name })}
									/>
								{/if}
							</td>
						{/each}
					</tr>
				{/if}
			</tbody>
			<tfoot>
				<tr>
					<th scope="row">{t('score.total')}</th>
					{#each totals as total, i (i)}
						<td><strong>{total}</strong> {tracker.rounds.length ? medal(ranks[i]) : ''}</td>
					{/each}
				</tr>
				{#if target !== undefined}
					<tr>
						<th scope="row" class="muted">{t('tracker.toTarget')}</th>
						{#each totals as total, i (i)}<td class="muted">{total >= target ? '✓' : target - total}</td>{/each}
					</tr>
				{/if}
			</tfoot>
		</table>
	</div>

	{#if !over && !readonly}
		{#if fields.length && selected !== undefined && input}
			{@const name = players[selected]}
			<div class="calc stack" aria-labelledby="calc-title">
				<div class="row between">
					<h3 id="calc-title">{t('tracker.calcTitle', { name, n: roundNo })}</h3>
					<span class="round-score" aria-live="polite"><span class="muted">{t('tracker.roundScore')}</span> <strong>{draftScores[selected]}</strong></span>
				</div>
				{#each fields as field (field.id)}
					<div class="field" class:off={zeroOn && field.type !== 'zero'}>
						{#if field.type === 'pick'}
							{@const picked = input.picks?.[field.id] ?? []}
							<div class="row between">
								<span class="label" lang={game.locale}>{field.label}</span>
								<span class="muted">{fieldPoints(field, input)}</span>
							</div>
							<div class="chips" role="group" aria-label={field.label}>
								{#each field.values as value (value)}
									{@const count = picked.filter((v) => v === value).length}
									<button class="chip" class:ghost={!count} aria-pressed={count > 0} onclick={() => pick(field, value)}>
										{value}{#if !field.unique && count > 1}<sup>×{count}</sup>{/if}
									</button>
								{/each}
								{#if !field.unique && picked.length}
									<button class="chip ghost" onclick={() => unpick(field)} aria-label={t('tracker.removeLast', { field: field.label })}>⌫</button>
								{/if}
							</div>
						{:else if field.type === 'number'}
							<label>
								<span class="label" lang={game.locale}>{field.label}</span>
								<input
									type="number"
									inputmode="numeric"
									value={input.numbers?.[field.id] ?? ''}
									oninput={(e) => setNumber(field, e.currentTarget.value)}
								/>
							</label>
						{:else}
							{@const auto = autoOn(field, input)}
							<label class="check">
								<input type="checkbox" checked={isFieldOn(field, input)} disabled={auto} onchange={() => toggle(field)} />
								<span class="label" lang={game.locale}>{field.label}</span>
								{#if field.type === 'bonus'}<span class="muted">+{field.points}</span>{/if}
								{#if auto}<span class="badge">{t('tracker.auto')}</span>{/if}
							</label>
						{/if}
						{#if field.hint}<small class="muted" lang={game.locale}>{field.hint}</small>{/if}
					</div>
				{/each}
				<div class="row">
					<button onclick={nextPlayer}>{selected + 1 < players.length ? t('play.nextPlayer') : t('tracker.done')}</button>
					<button class="ghost" onclick={() => update(() => ({}))}>{t('tracker.clear')}</button>
				</div>
			</div>
		{:else if fields.length}
			<p class="muted hint">{t('tracker.tapHint')}</p>
		{/if}
		<div class="row">
			<button onclick={endRound}>{t('tracker.endRound', { n: roundNo })}</button>
			{#if tracker.rounds.length}<button class="ghost" onclick={undoRound}>{t('tracker.undoRound')}</button>{/if}
		</div>
	{:else if over}
		<section class="over stack" aria-labelledby="over-title">
			<h3 id="over-title">{t('tracker.gameOver')}</h3>
			{#if leaders.length === 1}
				<p><strong>{t('tracker.winner', { name: leaders[0], points: totals[players.indexOf(leaders[0])] })}</strong></p>
			{:else}
				<p><strong>{t('tracker.tie', { names: leaders.join(', ') })}</strong></p>
				{#if score.tiebreakRule}<div class="rule" lang={game.locale}>{@html md(score.tiebreakRule)}</div>{/if}
			{/if}
			<ol class="ranking">
				{#each ranking as { name, i } (i)}
					<li><span class="medal">{medal(ranks[i]) || ranks[i]}</span> {name} <strong>{totals[i]}</strong></li>
				{/each}
			</ol>
			{#if !readonly}
				<div class="row">
					<button onclick={onfinish}>{t('tracker.save')}</button>
					<button class="ghost" onclick={playOn}>{t('tracker.anotherRound')}</button>
					<button class="ghost" onclick={undoRound}>{t('tracker.undoRound')}</button>
				</div>
			{/if}
		</section>
	{/if}
</section>

<style>
	h2 { margin: 0; font-size: 1.1rem; }
	h3 { margin: 0; font-size: 1rem; }
	.between { justify-content: space-between; }
	.hint { margin: 0; font-size: 0.9rem; }
	.flag {
		margin: 0;
		padding: 0.5rem 0.75rem;
		border-radius: 8px;
		background: color-mix(in srgb, var(--accent) 15%, transparent);
		color: var(--text);
		font-weight: 600;
	}
	.scroll { overflow-x: auto; }
	table { font-variant-numeric: tabular-nums; }
	th, td { text-align: center; white-space: nowrap; }
	thead th { font-size: 0.9rem; }
	tbody th, tfoot th { text-align: left; }
	/* Round / total labels stay visible while scrolling through many players */
	tr > :first-child { position: sticky; left: 0; background: var(--surface); }
	.dot {
		display: inline-block;
		width: 0.7rem;
		height: 0.7rem;
		margin-right: 0.3rem;
		border-radius: 999px;
		background: var(--accent);
		vertical-align: baseline;
	}
	.current td, .current th { background: color-mix(in srgb, var(--accent) 6%, var(--surface)); }
	.cell { min-width: 3rem; padding: 0.3rem 0.6rem; }
	td input { width: 4.5rem; text-align: center; }
	.calc { border: 1px solid var(--accent); border-radius: var(--radius); padding: 0.75rem; }
	.round-score strong { font-size: 1.4rem; }
	.field { display: grid; gap: 0.3rem; }
	.field.off { opacity: 0.4; }
	.label { font-weight: 600; }
	.chips { display: flex; flex-wrap: wrap; gap: 0.35rem; }
	.chip { min-width: 2.6rem; min-height: 2.6rem; padding: 0.3rem 0.5rem; font-variant-numeric: tabular-nums; }
	.check { display: flex; align-items: center; gap: 0.5rem; font-size: 1rem; min-height: 2.4rem; }
	.check input { width: 1.3rem; height: 1.3rem; }
	.badge {
		padding: 0 0.4rem;
		border-radius: 999px;
		font-size: 0.75rem;
		background: color-mix(in srgb, var(--accent) 15%, transparent);
		color: var(--accent);
	}
	.over { border: 1px solid var(--accent); border-radius: var(--radius); padding: 0.75rem 1rem; }
	.over p { margin: 0; }
	.rule :global(p) { margin: 0; }
	.ranking { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.2rem; }
	.medal { display: inline-block; min-width: 1.6rem; }
</style>
