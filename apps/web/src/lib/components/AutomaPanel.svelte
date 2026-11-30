<script lang="ts">
	import { api } from '#lib/api.ts';
	import FlipDeckPanel from '#lib/components/FlipDeckPanel.svelte';
	import { onLocaleChange, t, tn } from '#lib/i18n/index.svelte.ts';
	import type { AutomaProgress } from '#lib/session.ts';
	import { untrack } from 'svelte';

	/**
	 * Paquet automa carte par carte. `progress` (seed + carte en cours) peut être gardé par le parent :
	 * le même seed redonne le même paquet, on reprend donc là où on en était.
	 */
	let {
		slug,
		expansions,
		module,
		progress = $bindable()
	}: {
		slug: string;
		expansions: string[];
		/** Use the automa this module (scenario) brings instead of the game's own */
		module?: string;
		progress?: AutomaProgress;
	} = $props();

	type Deck = Awaited<ReturnType<ReturnType<typeof api>['automa']>>;
	let deck = $state<Deck>();
	let error = $state('');

	async function load(seed?: number): Promise<Deck | undefined> {
		error = '';
		try {
			deck = await api().automa(slug, expansions, seed, module);
			return deck;
		} catch (e) {
			error = (e as Error).message;
		}
	}

	// Reprise d'un paquet déjà commencé (page rechargée)
	$effect(() => {
		if (progress && !deck) untrack(() => load(progress!.seed));
	});

	async function start() {
		const d = await load();
		if (d) progress = { seed: d.seed, index: -1, turn: 0 };
	}

	// Flip-deck automa: the definition is loaded at once, the panel asks for the starting counters
	$effect(() => {
		if (!progress && !deck) untrack(() => load());
	});
	const flipDeck = $derived(deck?.flipDeck);

	async function draw() {
		if (!deck || !progress) return;
		let { seed, index, turn } = progress;
		if (index + 1 >= deck.cards.length) {
			if (!deck.reshuffle) return;
			const d = await load(); // pioche vide : on remélange
			if (!d) return;
			seed = d.seed;
			index = -1;
		}
		progress = { seed, index: index + 1, turn: turn + 1 };
	}

	// Nouvelle langue : même paquet (même seed), on reste sur la carte en cours
	onLocaleChange(() => {
		if (progress || deck) load(progress?.seed);
	});

	const card = $derived(deck && progress && progress.index >= 0 ? deck.cards[progress.index] : undefined);
	const remaining = $derived(deck && progress ? deck.cards.length - progress.index - 1 : 0);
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
		<button class:ghost={!!progress} onclick={start}>{progress ? t('solo.restart') : t('solo.start')}</button>
	</div>
	{#if error}<p class="error">{error}</p>{/if}

	{#if deck && progress}
		<div class="stack">
			<strong class="name">{deck.name}</strong>
			{#if deck.intro}<p class="muted">{deck.intro}</p>{/if}
			{#if card}
				<article class="card automa-card">
					<span class="muted">{t('solo.turn', { n: progress.turn })}</span>
					<h3>{card.title}</h3>
					<p>{card.text}</p>
				</article>
			{/if}
			<div class="row">
				<button onclick={draw} disabled={!deck.reshuffle && remaining === 0}>{t('solo.next')}</button>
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
	p { margin: 0; }
</style>
