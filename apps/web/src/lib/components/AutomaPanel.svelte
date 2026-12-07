<script lang="ts">
	import { api } from '#lib/api.ts';
	import AutomaOptionsPicker from '#lib/components/AutomaOptions.svelte';
	import FlipDeckPanel from '#lib/components/FlipDeckPanel.svelte';
	import ReactionPanel from '#lib/components/ReactionPanel.svelte';
	import RoundDrawPanel from '#lib/components/RoundDrawPanel.svelte';
	import { onLocaleChange, t, tn } from '#lib/i18n/index.svelte.ts';
	import { md } from '#lib/markdown.ts';
	import type { AutomaOptions, AutomaProgress } from '#lib/session.ts';
	import { roundDrawDeal } from '@meeple-marshal/shared';
	import { untrack } from 'svelte';

	/**
	 * Automa deck card by card. `progress` (seed + current card) can be kept by the parent:
	 * the same seed gives the same deck again, so the deck resumes where it was.
	 */
	let {
		slug,
		expansions,
		module,
		players = 1,
		preset,
		progress = $bindable()
	}: {
		slug: string;
		expansions: string[];
		/** Use the automa this module (scenario) brings instead of the game's own */
		module?: string;
		/** Human player count: cards with a `when` on players are dealt for it (1 on the Solo tab) */
		players?: number;
		/** Options picked in the game mode step: the deck starts with them at once (card deck), no picker shown */
		preset?: AutomaOptions;
		progress?: AutomaProgress;
	} = $props();

	type Deck = Awaited<ReturnType<ReturnType<typeof api>['automa']>>;
	let deck = $state<Deck>();
	let error = $state('');

	/** Difficulty and round draw (rival objectives) picked before starting, kept for a restart */
	let options = $state<AutomaOptions>(untrack(() => $state.snapshot(preset) ?? { counts: {} }));

	async function load(seed?: number, variants?: Record<string, string>, counts?: Record<string, number>): Promise<Deck | undefined> {
		error = '';
		try {
			deck = await api().automa(slug, expansions, { seed, module, variants, counts, players });
			return deck;
		} catch (e) {
			error = (e as Error).message;
		}
	}

	// Resuming a deck already started (page reloaded)
	$effect(() => {
		if (progress && !deck) untrack(() => load(progress!.seed, progress!.variants));
	});

	async function start() {
		const d = await load(undefined, undefined, $state.snapshot(options.counts));
		if (!d) return;
		const def = d.roundDraw;
		const count = options.drawCount ?? def?.count ?? 0;
		const draw = def && (options.useDraw ?? !def.optional) ? { count, state: roundDrawDeal(def, count, Math.random) } : undefined;
		progress = { seed: d.seed, index: -1, turn: 0, variants: d.variants, draw };
	}

	// Not started yet: the definition is loaded at once (flip deck: the panel asks for the starting counters; card deck:
	// the difficulty and round-draw options), and again when the expansions change (they decide the options offered).
	// Options picked in the game mode step: a card deck starts right away with them.
	const expansionsKey = $derived(expansions.join(','));
	$effect(() => {
		void expansionsKey;
		if (untrack(() => progress)) return;
		untrack(async () => {
			const d = await load();
			if (preset && d && !d.flipDeck && !d.reactions && !progress) await start();
		});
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

	// New language: same deck (same seed), stay on the current card
	onLocaleChange(() => {
		if (progress || deck) load(progress?.seed, progress?.variants);
	});

	const card = $derived(deck && progress && progress.index >= 0 ? deck.cards[progress.index] : undefined);
	const remaining = $derived(deck && progress ? deck.cards.length - progress.index - 1 : 0);
	const variantOf = (id?: string) => deck?.difficulty?.variants.find((v) => v.id === id);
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
		{#if deck.intro}<div class="muted md">{@html md(deck.intro)}</div>{/if}
		{#if error}<p class="error" role="alert">{error}</p>{/if}
		<FlipDeckPanel
			def={flipDeck}
			bind:run={
				() => progress?.flip,
				(flip) => (progress = { seed: deck!.seed, index: -1, turn: 0, flip })
			}
		/>
	</div>
{:else if deck?.reactions}
	<div class="stack automa">
		<div class="row">
			<strong class="name">{deck.name}</strong>
			{#if progress?.reaction}
				<button class="ghost" onclick={() => (progress = undefined)}>{t('solo.restart')}</button>
			{/if}
		</div>
		{#if deck.intro}<div class="muted md">{@html md(deck.intro)}</div>{/if}
		{#if error}<p class="error" role="alert">{error}</p>{/if}
		<ReactionPanel
			reactions={deck.reactions}
			dice={deck.dice ?? []}
			prompt={deck.prompt}
			optionPrompt={deck.optionPrompt}
			bind:run={
				() => progress?.reaction,
				(reaction) => (progress = { seed: deck!.seed, index: -1, turn: reaction?.turn ?? 0, reaction })
			}
		/>
	</div>
{:else}
<div class="stack automa">
	<div class="row">
		{#if deck && !progress && !preset}
			<AutomaOptionsPicker {deck} bind:options />
		{/if}
		<button class:ghost={!!progress} onclick={start}>{progress ? t('solo.restart') : t('solo.start')}</button>
	</div>
	{#if error}<p class="error" role="alert">{error}</p>{/if}

	{#if deck && progress}
		<div class="stack">
			<strong class="name">{deck.name}</strong>
			{#if deck.intro}<div class="muted md">{@html md(deck.intro)}</div>{/if}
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
					<div class="text md">{@html md(card.text)}</div>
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
	.md :global(p) { margin: 0 0 0.5rem; }
	.md :global(p:last-child) { margin-bottom: 0; }
	.automa-card .tiebreaker { margin-top: 0.5rem; }
	.automa-card .reshuffle { margin-top: 0.5rem; font-style: italic; }
	.tag { font-size: 0.75rem; padding: 0.1rem 0.4rem; border-radius: 999px; background: var(--variant, #a12); color: #fff; vertical-align: middle; }
	p { margin: 0; }
</style>
