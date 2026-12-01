<script lang="ts">
	import { api } from '#lib/api.ts';
	import FlipDeckPanel from '#lib/components/FlipDeckPanel.svelte';
	import RoundDrawPanel from '#lib/components/RoundDrawPanel.svelte';
	import { onLocaleChange, t, tn } from '#lib/i18n/index.svelte.ts';
	import type { AutomaProgress } from '#lib/session.ts';
	import { roundDrawDeal } from '@ubc/shared';
	import { untrack } from 'svelte';

	/**
	 * Paquet automa carte par carte. `progress` (seed + carte en cours) peut être gardé par le parent :
	 * le même seed redonne le même paquet, on reprend donc là où on en était.
	 */
	let {
		slug,
		expansions,
		module,
		players = 1,
		progress = $bindable()
	}: {
		slug: string;
		expansions: string[];
		/** Use the automa this module (scenario) brings instead of the game's own */
		module?: string;
		/** Human player count: cards with a `when` on players are dealt for it (1 on the Solo tab) */
		players?: number;
		progress?: AutomaProgress;
	} = $props();

	type Deck = Awaited<ReturnType<ReturnType<typeof api>['automa']>>;
	let deck = $state<Deck>();
	let error = $state('');

	/** Difficulty picked before starting: variant id → how many cards are dealt in it */
	let counts = $state<Record<string, number>>({});
	/** Round draw (rival objectives) picked before starting: used or not (optional ones start off), cards per round */
	let useDraw = $state<boolean>();
	let drawCount = $state<number>();

	async function load(seed?: number, variants?: Record<string, string>, counts?: Record<string, number>): Promise<Deck | undefined> {
		error = '';
		try {
			deck = await api().automa(slug, expansions, { seed, module, variants, counts, players });
			return deck;
		} catch (e) {
			error = (e as Error).message;
		}
	}

	// Reprise d'un paquet déjà commencé (page rechargée)
	$effect(() => {
		if (progress && !deck) untrack(() => load(progress!.seed, progress!.variants));
	});

	async function start() {
		const d = await load(undefined, undefined, $state.snapshot(counts));
		if (!d) return;
		const def = d.roundDraw;
		const count = drawCount ?? def?.count ?? 0;
		const draw = def && (useDraw ?? !def.optional) ? { count, state: roundDrawDeal(def, count, Math.random) } : undefined;
		progress = { seed: d.seed, index: -1, turn: 0, variants: d.variants, draw };
	}

	// Not started yet: the definition is loaded at once (flip deck: the panel asks for the starting counters; card deck:
	// the difficulty and round-draw options), and again when the expansions change (they decide the options offered)
	const expansionsKey = $derived(expansions.join(','));
	$effect(() => {
		void expansionsKey;
		if (!untrack(() => progress)) untrack(() => load());
	});
	const flipDeck = $derived(deck?.flipDeck);

	async function draw() {
		if (!deck || !progress) return;
		let { seed, index, turn } = progress;
		const variants = progress.variants;
		let roundDraw = progress.draw;
		// Empty deck, or a reshuffle card was just drawn: reshuffle the whole deck, same difficulty
		const reshuffleCard = !!deck.cards[index]?.reshuffle;
		if (index + 1 >= deck.cards.length || reshuffleCard) {
			if (!deck.reshuffle && !reshuffleCard) return;
			const d = await load(undefined, variants ?? {});
			if (!d) return;
			seed = d.seed;
			index = -1;
			// an empty deck starts a new round (not a reshuffle card): deal its round draw
			if (!reshuffleCard && roundDraw && d.roundDraw) {
				roundDraw = { ...roundDraw, state: roundDrawDeal(d.roundDraw, roundDraw.count, Math.random, roundDraw.state) };
			}
		}
		progress = { seed, index: index + 1, turn: turn + 1, variants, draw: roundDraw };
	}

	// Nouvelle langue : même paquet (même seed), on reste sur la carte en cours
	onLocaleChange(() => {
		if (progress || deck) load(progress?.seed, progress?.variants);
	});

	const card = $derived(deck && progress && progress.index >= 0 ? deck.cards[progress.index] : undefined);
	const remaining = $derived(deck && progress ? deck.cards.length - progress.index - 1 : 0);
	const variantOf = (id?: string) => deck?.difficulty?.variants.find((v) => v.id === id);
	/** Cards still free for a variant picker: the cards with a variant minus those already taken by the other pickers */
	const pickable = (id: string, max: number) => {
		const others = Object.entries(counts).reduce((n, [v, c]) => (v === id ? n : n + c), 0);
		return Math.min(max, (deck?.difficulty?.cards ?? 0) - others);
	};
	/** Total difficulty level: sum of each variant's points × cards */
	const level = (byVariant: Record<string, number>) =>
		Object.entries(byVariant).reduce((n, [v, c]) => n + (variantOf(v)?.points ?? 0) * c, 0);
	const dealtCounts = $derived(
		Object.values(progress?.variants ?? {}).reduce<Record<string, number>>((m, v) => ({ ...m, [v]: (m[v] ?? 0) + 1 }), {})
	);
	/** Per variant, the titles of the cards dealt in it, so the player knows what they play against (one per card id) */
	const dealtTitles = $derived(
		(deck?.difficulty?.variants ?? []).map((v) => ({
			label: v.label,
			cards: [...new Map(deck!.cards.filter((c) => c.variant === v.id).map((c) => [c.id, c.title])).values()]
		}))
	);
</script>

{#if flipDeck && deck}
	<div class="stack automa">
		<div class="row">
			<strong class="name">{deck.name}</strong>
			{#if progress?.flip}
				<button class="ghost" onclick={() => (progress = undefined)}>{t('solo.restart')}</button>
			{/if}
		</div>
		{#if deck.intro}<p class="muted">{deck.intro}</p>{/if}
		{#if error}<p class="error">{error}</p>{/if}
		<FlipDeckPanel
			def={flipDeck}
			bind:run={
				() => progress?.flip,
				(flip) => (progress = { seed: deck!.seed, index: -1, turn: 0, flip })
			}
		/>
	</div>
{:else}
<div class="stack automa">
	<div class="row">
		{#if deck?.difficulty && !progress}
			{#each deck.difficulty.variants as v (v.id)}
				<label class="row">
					{v.label}
					<select bind:value={() => counts[v.id] ?? 0, (n) => (counts = { ...counts, [v.id]: Number(n) })}>
						{#each Array.from({ length: pickable(v.id, v.max) + 1 }, (_, i) => i) as n (n)}<option value={n}>{n}</option>{/each}
					</select>
				</label>
			{/each}
			<span class="muted">{t('solo.level', { label: deck.difficulty.label, n: level(counts) })}</span>
		{/if}
		{#if deck?.roundDraw && !progress}
			{@const rd = deck.roundDraw}
			{#if rd.optional}
				<label class="row"><input type="checkbox" bind:checked={() => useDraw ?? false, (v) => (useDraw = v)} /> {t('solo.draw.use', { label: rd.label })}</label>
			{/if}
			{#if (useDraw ?? !rd.optional) && rd.counts.length > 1}
				<label class="row">
					{t('solo.draw.count')}
					<select bind:value={() => drawCount ?? rd.count, (n) => (drawCount = Number(n))}>
						{#each rd.counts as n (n)}<option value={n}>{n}</option>{/each}
					</select>
				</label>
			{/if}
		{/if}
		<button class:ghost={!!progress} onclick={start}>{progress ? t('solo.restart') : t('solo.start')}</button>
	</div>
	{#if error}<p class="error">{error}</p>{/if}

	{#if deck && progress}
		<div class="stack">
			<strong class="name">{deck.name}</strong>
			{#if deck.intro}<p class="muted">{deck.intro}</p>{/if}
			{#if deck.difficulty}
				<p class="muted">
					{t('solo.level', { label: deck.difficulty.label, n: level(dealtCounts) })} ·
					{#each dealtTitles as d, i (d.label)}{#if i}{' · '}{/if}{t('solo.hardCards', { label: d.label, cards: d.cards.length ? d.cards.join(', ') : t('solo.none') })}{/each}
				</p>
			{/if}
			{#if card}
				<article class="card automa-card" style:--variant={variantOf(card.variant)?.color} class:variant={!!card.variant}>
					<span class="muted">{t('solo.turn', { n: progress.turn })}</span>
					<h3>
						{card.title}
						{#if variantOf(card.variant)?.tag}<span class="tag">{variantOf(card.variant)?.tag}</span>{/if}
					</h3>
					<p class="text">{card.text}</p>
					{#if card.tiebreaker}<p class="tiebreaker"><strong>{deck.tiebreaker}</strong> {card.tiebreaker}</p>{/if}
					{#if card.reshuffle}<p class="muted reshuffle">{t('solo.reshuffleCard')}</p>{/if}
				</article>
			{/if}
			{#if progress.draw && deck.roundDraw}
				<RoundDrawPanel def={deck.roundDraw} bind:state={() => progress!.draw!.state, (s) => (progress = { ...progress!, draw: { ...progress!.draw!, state: s } })} />
			{/if}
			<div class="row">
				<button onclick={draw} disabled={!deck.reshuffle && !card?.reshuffle && remaining === 0}>{t('solo.next')}</button>
				<span class="muted">{tn('solo.remaining', remaining)}</span>
			</div>
		</div>
	{/if}
</div>
{/if}

<style>
	.name { font-size: 1.15rem; }
	.automa-card { border: 2px solid var(--accent); max-width: 360px; }
	.automa-card h3 { margin: 0.25rem 0; }
	.automa-card.variant { border-color: var(--variant, #a12); }
	.automa-card .text { white-space: pre-line; }
	.automa-card .tiebreaker { margin-top: 0.5rem; }
	.automa-card .reshuffle { margin-top: 0.5rem; font-style: italic; }
	.tag { font-size: 0.75rem; padding: 0.1rem 0.4rem; border-radius: 999px; background: var(--variant, #a12); color: #fff; vertical-align: middle; }
	p { margin: 0; }
</style>
