<script lang="ts">
	import { api } from '#lib/api.ts';
	import AutomaOptionsPicker from '#lib/components/AutomaOptions.svelte';
	import ExpansionPicker from '#lib/components/ExpansionPicker.svelte';
	import PlayerOrder from '#lib/components/PlayerOrder.svelte';
	import { PLAYER_COLORS, defaultColor } from '#lib/colors.ts';
	import { randomRobotName } from '#lib/robots.ts';
	import { onLocaleChange, t } from '#lib/i18n/index.svelte.ts';
	import type { AutomaOptions } from '#lib/session.ts';
	import {
		automaPlays,
		automaSeats,
		available,
		choiceSlots,
		playerCounts,
		playerRange,
		conditionExpansions,
		matches,
		hasDifficulty,
		passesFilters,
		targetOptions,
		type AutomaDeck,
		type GameDetail,
		type PoolItem,
		type SetupStepDef
	} from '@meeple-marshal/shared';
	import { untrack } from 'svelte';

	/**
	 * First step of a new game: players and turn order, expansions, and the players' choices
	 * for the setup draws (characters, modules…), and the automa when it can be played with that many players.
	 */
	let {
		game,
		names = $bindable(),
		colors = $bindable(),
		bots = $bindable(),
		expansions = $bindable(),
		choices = $bindable(),
		counts = $bindable(),
		filters = $bindable(),
		difficulty = $bindable(),
		target = $bindable(),
		automa = $bindable(),
		keepSelection = false,
		known = [],
		onsubmit
	}: {
		game: GameDetail;
		names: string[];
		/** Colour id per player, aligned with `names` */
		colors: string[];
		/** Automa seats in the turn order (`bots[i]` for `names[i]`), added and removed with the automa */
		bots: boolean[];
		/** Expansions owned, hence in play: their content is turned on module by module */
		expansions: string[];
		/** One id per draw slot, '' = random */
		choices: Record<string, string[]>;
		/** Items each player takes on a `maxPerPlayer` step (step id → count per player) */
		counts: Record<string, number[]>;
		/** Setup filters: filter id → option ids kept for random draws; a filter absent = all kept */
		filters: Record<string, string[]>;
		/** Wanted total setup difficulty; absent bound = none */
		difficulty: { min?: number; max?: number };
		/** Target score picked among `rounds.target` / `targets`; absent = `rounds.target` */
		target?: number;
		/** Automa played or not, and its options (difficulty, round draw); used only when `automaPlays` */
		automa: { on: boolean; options: AutomaOptions };
		/** Do not replace `expansions` with the owned ones (selection restored from a session) */
		keepSelection?: boolean;
		/** Player names already used, picked in a list (see PlayerOrder) */
		known?: string[];
		/** `skipSetup`: the game is already set up on the table, go straight to the game */
		onsubmit: (request: { choices: Record<string, (string | null)[]>; counts: Record<string, number[]>; skipSetup: boolean }) => void;
	} = $props();

	/** Human players only: the automa seats do not count for the setup nor the automa */
	const humanNames = $derived(names.filter((_, i) => !bots[i]));
	const players = $derived(humanNames.length);
	/** Player counts allowed: the game's, widened by the selected expansions */
	const playerLimits = $derived(playerRange(game, expansions));
	/** Rank of a row of the turn order among the human players */
	const humanIndex = (row: number) => names.slice(0, row).filter((_, i) => !bots[i]).length;

	interface ChoiceStep {
		step: SetupStepDef;
		pool: PoolItem[];
		slots: number;
		perPlayer?: number;
		/** Items per player, on a perPlayer step (between `perPlayer` and `maxPerPlayer`) */
		counts?: number[];
		/** Yes/no module choice, shown as a checkbox: `on` brings a module, `off` does not */
		toggle?: { on: PoolItem; off: PoolItem };
	}

	/**
	 * A single draw from exactly two items, only one of which is a module (`modules/<id>/`): it is a yes/no choice
	 * (e.g. "Without CHOAM" / "With the CHOAM module").
	 */
	function toggleOf(pool: PoolItem[], slots: number, perPlayer?: number): ChoiceStep['toggle'] {
		if (slots !== 1 || perPlayer || pool.length !== 2) return undefined;
		const modules = game.setup?.modules ?? {};
		const [a, b] = pool;
		if (modules[a.id] && !modules[b.id]) return { on: a, off: b };
		if (modules[b.id] && !modules[a.id]) return { on: b, off: a };
		return undefined;
	}

	// Draw steps that apply with the player count, the selected modules and the choices already made
	// (e.g. the temple module disappears when the Owl board is forced)
	const choiceSteps = $derived.by<ChoiceStep[]>(() => {
		const def = game.setup;
		if (!def) return [];
		const known: Record<string, string[]> = {};
		const result: ChoiceStep[] = [];
		for (const step of def.steps) {
			if (!step.choose) continue;
			known[step.id] = [];
			if (!matches(step.when, players, expansions, known)) continue;
			const pool = (def.pools[step.choose.pool] ?? []).filter((i) => available(i, expansions));
			const slots = choiceSlots(step.choose, players, counts[step.id]);
			const c: ChoiceStep = {
				step,
				pool,
				slots,
				perPlayer: step.choose.perPlayer,
				counts: step.choose.perPlayer ? playerCounts(step.choose, players, counts[step.id]) : undefined,
				toggle: toggleOf(pool, slots, step.choose.perPlayer)
			};
			// Slots left to chance: '' (the condition stays open)
			known[step.id] = Array.from({ length: c.slots }, (_, i) => valueAt(c, i));
			result.push(c);
		}
		return result;
	});

	/** Setup filters on a pool drawn by an applicable step */
	const activeFilters = $derived(
		(game.setup?.filters ?? []).filter((f) => choiceSteps.some((c) => c.step.choose?.pool === f.pool))
	);
	const kept = (f: { id: string; options: { id: string }[] }) => filters[f.id] ?? f.options.map((o) => o.id);
	function setFilter(f: { id: string; options: { id: string }[] }, option: string, on: boolean) {
		const next = on ? [...kept(f), option] : kept(f).filter((o) => o !== option);
		filters = { ...filters, [f.id]: f.options.map((o) => o.id).filter((o) => next.includes(o)) };
	}

	/** Difficulty range: only for games whose pools carry difficulties */
	const scored = $derived(!!game.setup && hasDifficulty(game.setup.pools));
	function setBound(bound: 'min' | 'max', input: HTMLInputElement) {
		const v = input.valueAsNumber;
		difficulty = { ...difficulty, [bound]: Number.isNaN(v) ? undefined : v };
	}

	/** Target scores offered (score.yml → rounds.targets): only when there is a real choice */
	const targets = $derived(game.score?.rounds ? targetOptions(game.score.rounds) : []);

	/** Draws made per player (characters…): picked in each player's row of the turn order */
	const perPlayerSteps = $derived(choiceSteps.filter((c) => c.perPlayer));
	/** Other draws (modules, board sides…) */
	const sharedSteps = $derived(choiceSteps.filter((c) => !c.perPlayer));
	/**
	 * Expansion a draw belongs to (`when: { expansion }`), when the game lists it. With a list
	 * (`expansion: [a, b]`, any of), the draw goes under the first selected one in the game's expansion order
	 */
	const expansionOf = (c: ChoiceStep) => {
		const ids = conditionExpansions(c.step.when);
		return game.expansions.find((e) => ids.includes(e.id) && expansions.includes(e.id))?.id;
	};
	/** Base-game draws: picked in the choices block */
	const baseSteps = $derived(sharedSteps.filter((c) => !expansionOf(c)));
	/** Draws of an expansion (its modules…): picked in that expansion's sub-section */
	const stepsOf = (expansion: string) => sharedSteps.filter((c) => expansionOf(c) === expansion);
	/** Owned expansions with draws (their modules…), in the game's order: one group each in the choices block */
	const expansionGroups = $derived(
		game.expansions.filter((e) => expansions.includes(e.id) && stepsOf(e.id).length)
	);
	// ---- Automa: the game's own one, when it can be played with this many players (Arnak: solo, Dune: 1-2)
	const ownAutoma = $derived(game.automas?.find((a) => !a.module));
	const automaActive = $derived(!!ownAutoma && automaPlays(ownAutoma, players, expansions));
	/** Its definition (options offered depend on the expansions in play) */
	let automaDeck = $state<AutomaDeck>();
	async function loadAutoma() {
		try {
			automaDeck = await api().automa(game.slug, expansions, { players });
		} catch {
			automaDeck = undefined; // no options shown; the automa can still be turned on or off
		}
	}
	const automaKey = $derived(automaActive ? expansions.join(',') : undefined);
	$effect(() => {
		if (automaKey !== undefined) untrack(loadAutoma);
	});
	onLocaleChange(() => {
		if (automaKey !== undefined) loadAutoma();
	});

	// The automa takes its seats in the turn order (Dune solo: 2 rivals), named after a famous robot or AI
	const wantedBots = $derived(automaActive && automa.on && ownAutoma ? automaSeats(ownAutoma, players) : 0);
	$effect(() => {
		const want = wantedBots;
		const have = bots.filter(Boolean).length;
		if (want !== have) untrack(() => seatBots(want - have));
	});
	/** Adds (`delta` > 0, at the end) or removes (the last ones) automa seats */
	function seatBots(delta: number) {
		const rows = names.map((name, i) => ({ name, color: colors[i] ?? defaultColor(i), bot: !!bots[i] }));
		for (let k = 0; k < delta; k++) {
			const color = PLAYER_COLORS.find((c) => !rows.some((r) => r.color === c.id))?.id ?? defaultColor(rows.length);
			rows.push({ name: randomRobotName(rows.map((r) => r.name)), color, bot: true });
		}
		for (let k = 0; k < -delta; k++) {
			const last = rows.findLastIndex((r) => r.bot);
			if (last >= 0) rows.splice(last, 1);
		}
		names = rows.map((r) => r.name);
		colors = rows.map((r) => r.color);
		bots = rows.map((r) => r.bot);
	}

	/** Value of a slot, ignored when the item is no longer available (module removed…); an unchecked module is off */
	function valueAt(c: ChoiceStep, i: number): string {
		const id = choices[c.step.id]?.[i] ?? '';
		if (c.pool.some((p) => p.id === id)) return id;
		return c.toggle?.off.id ?? '';
	}

	function setChoice(c: ChoiceStep, i: number, id: string) {
		const slots = Array.from({ length: c.slots }, (_, k) => valueAt(c, k));
		slots[i] = id;
		choices = { ...choices, [c.step.id]: slots };
	}

	/** First slot of human player `p` on a perPlayer step */
	const offset = (c: ChoiceStep, p: number) => c.counts!.slice(0, p).reduce((a, b) => a + b, 0);
	/** Each player's slots on a perPlayer step */
	const slotsByPlayer = (c: ChoiceStep) => c.counts!.map((n, p) => Array.from({ length: n }, (_, k) => valueAt(c, offset(c, p) + k)));

	/** Player `p` takes `n` items on a `maxPerPlayer` step: their slots grow or shrink, the others' stay theirs */
	function setCount(c: ChoiceStep, p: number, n: number) {
		const slots = slotsByPlayer(c);
		slots[p] = Array.from({ length: n }, (_, k) => slots[p][k] ?? '');
		choices = { ...choices, [c.step.id]: slots.flat() };
		counts = { ...counts, [c.step.id]: c.counts!.with(p, n) };
	}

	/** Already taken by another slot of the same step */
	const takenElsewhere = (c: ChoiceStep, i: number, id: string) =>
		Array.from({ length: c.slots }, (_, k) => k !== i && valueAt(c, k) === id).some(Boolean);

	function slotLabel(c: ChoiceStep, i: number): string {
		if (c.counts) {
			const p = c.counts.findIndex((_, q) => i < offset(c, q + 1));
			return humanNames[p] || t('common.player', { n: p + 1 });
		}
		return c.slots > 1 ? t('setup.slot', { n: i + 1 }) : '';
	}

	const shuffled = <T,>(items: T[]) =>
		items
			.map((item) => ({ item, r: Math.random() }))
			.sort((a, b) => a.r - b.r)
			.map((x) => x.item);

	/** Randomly picks each character / item; the expansions selected by the players are kept */
	function randomize() {
		choices = Object.fromEntries(
			choiceSteps.map((c) => {
				const pool = c.pool.filter((i) => passesFilters(i, c.step.choose!.pool, game.setup?.filters, filters));
				return [c.step.id, shuffled(pool).slice(0, c.slots).map((p) => p.id)];
			})
		);
	}

	/** Players reordered / removed (`indices`: old rows, in the new order): their per-player choices follow them */
	function followPlayers(rows: number[]) {
		// `bots` is already in the new order: rebuild the old one to know which old rows were human, and their rank
		const oldBots: boolean[] = [];
		rows.forEach((from, k) => (oldBots[from] = !!bots[k]));
		// a removed row (absent from `rows`) was a human player: the automa seats are never removed by hand
		const oldHuman = (row: number) => Array.from({ length: row }, (_, i) => !oldBots[i]).filter(Boolean).length;
		const indices = rows.filter((from) => !oldBots[from]).map(oldHuman);
		const next = { ...choices };
		const nextCounts = { ...counts };
		for (const c of choiceSteps) {
			if (!c.counts) continue;
			const old = slotsByPlayer(c);
			next[c.step.id] = indices.flatMap((from) => old[from] ?? Array(c.perPlayer).fill(''));
			nextCounts[c.step.id] = indices.map((from) => c.counts![from] ?? c.perPlayer!);
		}
		choices = next;
		counts = nextCounts;
	}

	function submit(skipSetup: boolean) {
		onsubmit({
			skipSetup,
			counts: Object.fromEntries(choiceSteps.filter((c) => c.counts).map((c) => [c.step.id, c.counts!])),
			choices: Object.fromEntries(
				choiceSteps.map((c) => [c.step.id, Array.from({ length: c.slots }, (_, i) => valueAt(c, i) || null)])
			)
		});
	}

	let form: HTMLFormElement;
	/** Native validation (empty names) before leaving the form */
	const skip = () => form.reportValidity() && submit(true);
</script>

<form class="card stack" bind:this={form} onsubmit={(e) => (e.preventDefault(), submit(!game.setup))}>
	<div class="actions row">
		{#if game.setup}
			<button type="submit">{t('play.toSetup')}</button>
			<button type="button" class="ghost" onclick={skip}>{t('play.skipSetup')}</button>
		{:else}
			<button type="submit">{t('play.start')}</button>
		{/if}
	</div>
	{#snippet choice(c: ChoiceStep)}
		{#if c.toggle}
			{@const on = c.toggle.on}
			<label class="toggle">
				<input
					type="checkbox"
					checked={valueAt(c, 0) === on.id}
					onchange={(e) => setChoice(c, 0, e.currentTarget.checked ? on.id : c.toggle!.off.id)}
				/>
				<span>
					<strong>{c.step.title}</strong>
					{#if on.description}<small class="muted">{on.description}</small>{/if}
				</span>
			</label>
		{:else}
		<div class="stack choice">
			<strong>{c.step.title}</strong>
			{#if c.pool.length < c.slots}
				<p class="error" role="alert">{t('setup.poolTooSmall', { available: c.pool.length, wanted: c.slots })}</p>
			{/if}
			<div class="row">
				{#each { length: c.slots }, i}
					<label>
						{#if slotLabel(c, i)}<span class="muted">{slotLabel(c, i)}</span>{/if}
						<select
							value={valueAt(c, i)}
							onchange={(e) => setChoice(c, i, e.currentTarget.value)}
							aria-label={[c.step.title, slotLabel(c, i)].filter(Boolean).join(' — ')}
						>
							<option value="">🎲 {t('setup.random')}</option>
							{#each c.pool as item (item.id)}
								<option value={item.id} disabled={takenElsewhere(c, i, item.id)}>{item.name}</option>
							{/each}
						</select>
					</label>
				{/each}
			</div>
		</div>
		{/if}
	{/snippet}

	<ExpansionPicker
		slug={game.slug}
		expansions={game.expansions}
		bind:selected={expansions}
		{keepSelection}
		legend={t('common.expansionsOwned')}
	/>

	{#if targets.length > 1}
		<fieldset class="target">
			<legend class="muted">{t('play.targetScore')}</legend>
			<div class="row">
				{#each targets as n (n)}
					<label>
						<input type="radio" name="target" value={n} checked={n === (target ?? game.score?.rounds?.target)} onchange={() => (target = n)} />
						{t('play.targetPoints', { n })}
					</label>
				{/each}
			</div>
		</fieldset>
	{/if}

	{#if sharedSteps.length || activeFilters.length || scored}
		<fieldset class="stack choices">
			<legend class="muted">{t('setup.choices')}</legend>
			<div class="row">
				<p class="muted hint">{t('setup.choicesHint')}</p>
				<button type="button" class="ghost" onclick={randomize}>{t('setup.randomize')}</button>
			</div>
			{#each activeFilters as f (f.id)}
				<!-- Random draws only use items with a checked option; the last one cannot be unchecked -->
				<fieldset class="filter">
					<legend><strong>{f.label}</strong></legend>
					<div class="row">
						{#each f.options as o (o.id)}
							{@const on = kept(f).includes(o.id)}
							<label>
								<input
									type="checkbox"
									checked={on}
									disabled={on && kept(f).length === 1}
									onchange={(e) => setFilter(f, o.id, e.currentTarget.checked)}
								/>
								{o.label}
							</label>
						{/each}
					</div>
				</fieldset>
			{/each}
			{#if scored}
				<!-- Random parts are redrawn until the setup's total difficulty fits; empty = no bound -->
				<fieldset class="filter">
					<legend><strong>{t('setup.difficultyRange')}</strong></legend>
					<div class="row">
						{#each ['min', 'max'] as const as bound (bound)}
							<label>
								<span class="muted">{t(bound === 'min' ? 'setup.difficultyMin' : 'setup.difficultyMax')}</span>
								<input
									type="number"
									class="bound"
									step="1"
									value={difficulty[bound] ?? ''}
									oninput={(e) => setBound(bound, e.currentTarget)}
								/>
							</label>
						{/each}
					</div>
				</fieldset>
			{/if}
			{#each baseSteps as c (c.step.id)}
				{@render choice(c)}
			{/each}
			<!-- One group per owned expansion, with its modules (its core content is one of them) -->
			{#each expansionGroups as exp (exp.id)}
				<fieldset class="stack expansion">
					<legend>{exp.name}</legend>
					{#each stepsOf(exp.id) as c (c.step.id)}
						{@render choice(c)}
					{/each}
				</fieldset>
			{/each}
		</fieldset>
	{/if}

	<fieldset class="stack players">
		<legend class="muted">{t('play.setupTitle')}</legend>
		<div class="row">
			<p class="muted hint">{t('play.orderHint')}</p>
			{#if perPlayerSteps.length && !sharedSteps.length}
				<button type="button" class="ghost" onclick={randomize}>{t('setup.randomize')}</button>
			{/if}
		</div>
		{#each perPlayerSteps as c (c.step.id)}
			{#if c.pool.length < c.slots}
				<p class="error" role="alert">{c.step.title} — {t('setup.poolTooSmall', { available: c.pool.length, wanted: c.slots })}</p>
			{/if}
		{/each}
		<PlayerOrder bind:players={names} bind:colors bind:bots {known} onreorder={followPlayers} min={playerLimits.min} max={playerLimits.max}>
			{#snippet extra(row)}
				{@const p = humanIndex(row)}
				{#each bots[row] ? [] : perPlayerSteps as c (c.step.id)}
					{@const n = c.counts?.[p] ?? 1}
					<!-- One column per draw: a player's characters stacked -->
					<span class="picks">
					{#each { length: n }, k}
						{@const i = offset(c, p) + k}
						<select
							value={valueAt(c, i)}
							onchange={(e) => setChoice(c, i, e.currentTarget.value)}
							title={c.step.title}
							aria-label={`${c.step.title} — ${slotLabel(c, i)}`}
						>
							<option value="">🎲 {t('setup.randomOf', { what: c.step.title })}</option>
							{#each c.pool as item (item.id)}
								<option value={item.id} disabled={takenElsewhere(c, i, item.id)}>{item.name}</option>
							{/each}
						</select>
					{/each}
					</span>
				{/each}
				<!-- +/− after every column, next to the ↑↓ arrows -->
				{#each bots[row] ? [] : perPlayerSteps as c (c.step.id)}
					{@const n = c.counts?.[p] ?? 1}
					{#if c.step.choose?.maxPerPlayer && c.step.choose.maxPerPlayer > (c.perPlayer ?? 1)}
						<span class="row count">
						{#if n > (c.perPlayer ?? 1)}
							<button type="button" class="ghost" onclick={() => setCount(c, p, n - 1)} aria-label={t('setup.fewerPicks', { what: c.step.title })} title={t('setup.fewerPicks', { what: c.step.title })}>−</button>
						{/if}
						{#if n < c.step.choose.maxPerPlayer}
							<button type="button" class="ghost" onclick={() => setCount(c, p, n + 1)} aria-label={t('setup.morePicks', { what: c.step.title })} title={t('setup.morePicks', { what: c.step.title })}>+</button>
						{/if}
						</span>
					{/if}
				{/each}
			{/snippet}
		</PlayerOrder>
	</fieldset>

	{#if automaActive && ownAutoma}
		<fieldset class="stack automa">
			<legend class="muted">{t('play.automa')}</legend>
			<label class="toggle">
				<input type="checkbox" bind:checked={() => automa.on, (on) => (automa = { ...automa, on })} />
				<span>
					<strong>{t('play.automaUse', { name: automaDeck?.name ?? ownAutoma.name })}</strong>
					<small class="muted">{t('play.automaHint')}</small>
				</span>
			</label>
			{#if automa.on && automaDeck && !automaDeck.flipDeck && (automaDeck.difficulty || automaDeck.roundDraw)}
				<div class="row">
					<AutomaOptionsPicker deck={automaDeck} bind:options={() => automa.options, (options) => (automa = { ...automa, options })} />
				</div>
			{/if}
		</fieldset>
	{/if}
</form>

<style>
	/* Buttons stay at the top while the form grows (players added, choices…) */
	.actions {
		position: sticky;
		top: 0.5rem;
		z-index: 1;
		background: var(--surface);
		margin: -0.5rem -0.5rem 0;
		padding: 0.5rem;
		border-radius: 8px;
		box-shadow: 0 6px 8px -6px color-mix(in srgb, var(--text) 15%, transparent);
	}
	.hint { margin: 0; font-size: 0.9rem; }
	.choices, .players, .automa, .filter, .target { border: none; padding: 0; margin: 0; }
	legend { padding: 0; margin-bottom: 0.25rem; }
	.choice { gap: 0.35rem; }
	.bound { width: 5rem; }
	.picks { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.35rem; }
	.picks select { width: 100%; }
	.count { gap: 0.35rem; flex: none; }
	.toggle { display: flex; gap: 0.5rem; align-items: flex-start; cursor: pointer; }
	.toggle input { margin-top: 0.2rem; }
	.toggle span { display: grid; gap: 0.1rem; }
	/* One sub-section per selected expansion, with its modules */
	.expansion {
		border: none;
		border-left: 3px solid var(--accent);
		margin: 0;
		padding: 0 0 0 0.75rem;
	}
	.expansion legend { font-weight: 600; float: left; width: 100%; }
</style>
