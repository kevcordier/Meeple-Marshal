<script lang="ts">
	import { colorStyle } from '#lib/colors.ts';
	import { t, tn } from '#lib/i18n/index.svelte.ts';
	import {
		countCards,
		flipDeckNewRound,
		flipDeckStart,
		flipDeckTurn,
		type ColorCounts,
		type FlipDeckDef,
		type FlipDeckState
	} from '@meeple-marshal/shared';

	/**
	 * Flip-deck automa (automa.yml → flipDeck, e.g. Mage Knight's Dummy player): the app simulates its deck.
	 * The parent keeps `run` (saved with the game session), so a reload resumes where it was.
	 */
	let { def, run = $bindable() }: { def: FlipDeckDef; run?: FlipDeckState } = $props();

	// ---- Before starting: starting counters and deck composition
	// Initial values only: the definition does not change while the panel is shown
	const zeros = () => Object.fromEntries(def.colors.map((c) => [c.id, 0]));
	const startDeck = () => ({ ...zeros(), ...def.deck });
	let counters = $state<ColorCounts>(zeros());
	let deck = $state<ColorCounts>(startDeck());
	const countersSet = $derived(countCards(counters));

	function step(counts: ColorCounts, color: string, delta: number) {
		counts[color] = Math.max(0, (counts[color] ?? 0) + delta);
	}

	function start() {
		run = flipDeckStart(def, $state.snapshot(counters), $state.snapshot(deck));
	}

	// ---- During the game
	let addCard = $state('');
	let addCounter = $state('');

	function play() {
		if (run) run = flipDeckTurn(def, run, Math.random);
	}

	function newRound() {
		if (!run) return;
		run = flipDeckNewRound(def, run, { card: addCard || undefined, counter: addCounter || undefined });
		addCard = '';
		addCounter = '';
	}

	const label = (id: string) => def.colors.find((c) => c.id === id)?.label ?? id;
	const regular = $derived(run?.last ? run.last.flipped.slice(0, run.last.flipped.length - run.last.extra) : []);
	const extra = $derived(run?.last ? run.last.flipped.slice(run.last.flipped.length - run.last.extra) : []);
	/** What the flipped cards make the automa do: one line per color flipped that has a text, in flip order */
	const effects = $derived(
		[...new Set(run?.last?.flipped ?? [])]
			.map((id) => def.colors.find((c) => c.id === id))
			.filter((c) => c?.text) as { id: string; label: string; text: string }[]
	);
</script>

{#snippet chip(color: string, n?: number)}
	<span class="badge" style={colorStyle(color)}>{label(color)}{n !== undefined ? ` × ${n}` : ''}</span>
{/snippet}

{#snippet stepper(counts: ColorCounts, legend: string)}
	<fieldset class="stack">
		<legend>{legend}</legend>
		<div class="steppers">
			{#each def.colors as c (c.id)}
				<div class="stepper">
					{@render chip(c.id)}
					<button class="ghost icon" onclick={() => step(counts, c.id, -1)} aria-label={t('solo.flip.less', { color: c.label })}>−</button>
					<span class="count">{counts[c.id] ?? 0}</span>
					<button class="ghost icon" onclick={() => step(counts, c.id, 1)} aria-label={t('solo.flip.more', { color: c.label })}>+</button>
				</div>
			{/each}
		</div>
	</fieldset>
{/snippet}

{#if !run}
	<div class="stack">
		{#if def.counters}
			{@render stepper(counters, t('solo.flip.startCounters', { label: def.counters.label, count: def.counters.start }))}
			{#if def.counters.start && countersSet !== def.counters.start}
				<p class="muted">{t('solo.flip.countersExpected', { label: def.counters.label, count: def.counters.start, set: countersSet })}</p>
			{/if}
		{/if}
		<details>
			<summary>{tn('solo.flip.deckSize', countCards(deck))}</summary>
			{@render stepper(deck, t('solo.flip.deck'))}
		</details>
		<div class="row">
			<button onclick={start} disabled={!countCards(deck)}>{t('solo.flip.start')}</button>
		</div>
	</div>
{:else}
	<div class="stack">
		<div class="row status">
			<strong>{t('solo.flip.round', { n: run.round })}</strong>
			<span class="muted">{t('solo.turn', { n: run.turn })}</span>
			<span>{tn('solo.flip.deckLeft', countCards(run.deck))}</span>
			<span class="muted">{tn('solo.flip.discard', countCards(run.discard))}</span>
		</div>
		{#if def.counters}
			<div class="row">
				<span class="muted">{def.counters.label}</span>
				{#each def.colors.filter((c) => run!.counters[c.id]) as c (c.id)}
					{@render chip(c.id, run.counters[c.id])}
				{:else}
					<span class="muted">—</span>
				{/each}
			</div>
		{/if}

		{#if run.last}
			<article class="card last" aria-live="polite">
				{#if run.last.announced || run.last.empty}
					<strong>{def.emptyDeck}</strong>
				{:else}
					<span class="muted">{t('solo.flip.flipped')}</span>
					<div class="row">
						{#each regular as color, i (i)}{@render chip(color)}{/each}
					</div>
					{#if extra.length}
						<span class="muted">{tn('solo.flip.extra', extra.length)}</span>
						<div class="row">
							{#each extra as color, i (i)}{@render chip(color)}{/each}
						</div>
					{/if}
					{#each effects as c (c.id)}
						<p class="effect"><strong>{c.label}</strong> — {c.text}</p>
					{/each}
				{/if}
			</article>
		{/if}

		<div class="row">
			<button onclick={play} disabled={run.endAnnounced}>{t('solo.flip.play')}</button>
		</div>

		<details open={run.endAnnounced}>
			<summary>{t('solo.flip.newRound')}</summary>
			<div class="stack">
				{#if run.endAnnounced}<p class="muted">{t('solo.flip.waiting')}</p>{/if}
				{#if def.addCard}
					<label class="stack">
						<span>{def.addCard}</span>
						<select bind:value={addCard}>
							<option value="">{t('solo.flip.none')}</option>
							{#each def.colors as c (c.id)}<option value={c.id}>{c.label}</option>{/each}
						</select>
					</label>
				{/if}
				{#if def.addCounter}
					<label class="stack">
						<span>{def.addCounter}</span>
						<select bind:value={addCounter}>
							<option value="">{t('solo.flip.none')}</option>
							{#each def.colors as c (c.id)}<option value={c.id}>{c.label}</option>{/each}
						</select>
					</label>
				{/if}
				<div class="row">
					<button class="ghost" onclick={newRound}>{t('solo.flip.startRound', { n: run.round + 1 })}</button>
				</div>
			</div>
		</details>
	</div>
{/if}

<style>
	fieldset { border: 0; padding: 0; margin: 0; }
	legend { font-weight: 600; margin-bottom: 0.25rem; }
	.steppers { display: flex; flex-wrap: wrap; gap: 0.5rem 1rem; }
	.stepper { display: flex; align-items: center; gap: 0.35rem; }
	.count { min-width: 1.5rem; text-align: center; font-variant-numeric: tabular-nums; }
	.status { gap: 0.5rem 1rem; flex-wrap: wrap; }
	.last { border: 2px solid var(--accent); max-width: 420px; }
	.badge {
		padding: 0.1rem 0.55rem;
		border-radius: 999px;
		border: 1px solid var(--border);
		background: color-mix(in srgb, var(--accent) 15%, transparent);
		color: var(--accent);
		font-variant-numeric: tabular-nums;
	}
	select { max-width: 100%; }
	.effect { margin: 0.25rem 0 0; }
</style>
