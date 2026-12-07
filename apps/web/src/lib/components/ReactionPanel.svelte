<script lang="ts">
	import { t } from '#lib/i18n/index.svelte.ts';
	import { md } from '#lib/markdown.ts';
	import type { ReactionRun } from '#lib/session.ts';
	import { rollDice, type AutomaDie, type AutomaReaction } from '@meeple-marshal/shared';

	/**
	 * Reaction-table automa (automa.yml → reactions, e.g. Concordia Solitaria's Contrarius): the player picks the card
	 * they just played (and the option they chose), the app shows the automa's reaction and rolls its dice.
	 * The parent keeps `run` (saved with the game session), so a reload shows the last reaction again.
	 */
	let {
		reactions,
		dice,
		prompt,
		optionPrompt,
		run = $bindable(),
	}: { reactions: AutomaReaction[]; dice: AutomaDie[]; prompt?: string; optionPrompt?: string; run?: ReactionRun } = $props();

	/** Reaction picked whose option is still to choose */
	let picking = $state<AutomaReaction>();
	/** "Change": the next pick replaces the shown reaction (same turn) */
	let replacing = $state(false);

	function pick(r: AutomaReaction) {
		if (r.options) picking = r;
		else resolve(r);
	}

	function resolve(r: AutomaReaction, option?: string) {
		const ids = (option ? r.options?.find((o) => o.id === option)?.dice : r.dice) ?? [];
		const turn = (run?.turn ?? 0) + (replacing ? 0 : 1);
		run = { turn: Math.max(turn, 1), card: r.id, option, rolls: rollDice(dice, ids, Math.random) };
		picking = undefined;
		replacing = false;
	}

	const shown = $derived(run && reactions.find((r) => r.id === run!.card));
	const shownOption = $derived(shown?.options?.find((o) => o.id === run?.option));
	const dieOf = (id: string) => dice.find((d) => d.id === id);
	const faceLabel = (die: string, face: string) => dieOf(die)?.labels?.[face] ?? face;
</script>

<div class="stack">
	{#if shown && run}
		<article class="card reaction">
			<span class="muted">{t('solo.turn', { n: run.turn })}</span>
			<h3>{shown.title}{#if shownOption}<span class="muted">{` · ${shownOption.label}`}</span>{/if}</h3>
			{#if (shownOption?.text ?? shown.text)}<div class="md">{@html md((shownOption?.text ?? shown.text)!)}</div>{/if}
			{#each run.rolls as roll, i (i)}
				<p class="roll"><strong>{t('solo.dieRoll', { die: dieOf(roll.die)?.name ?? roll.die, face: faceLabel(roll.die, roll.face) })}</strong></p>
			{/each}
			{#if !replacing}
				<button class="ghost small" onclick={() => (replacing = true)}>{t('solo.changeCard')}</button>
			{/if}
		</article>
	{/if}

	{#if picking}
		<p><strong>{optionPrompt?.replaceAll('{card}', picking.title) ?? t('solo.playedOption', { card: picking.title })}</strong></p>
		<div class="row wrap">
			{#each picking.options ?? [] as o (o.id)}
				<button onclick={() => resolve(picking!, o.id)}>{o.label}</button>
			{/each}
			<button class="ghost" onclick={() => (picking = undefined)}>{t('solo.cancel')}</button>
		</div>
	{:else}
		<p>{prompt ?? t('solo.playedCard')}</p>
		<div class="row wrap">
			{#each reactions as r (r.id)}
				<button class="ghost" onclick={() => pick(r)}>{r.title}</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.reaction { border: 2px solid var(--accent); max-width: 360px; }
	.reaction h3 { margin: 0.25rem 0; }
	.md :global(p) { margin: 0 0 0.5rem; }
	.md :global(p:last-child) { margin-bottom: 0; }
	.roll { margin: 0.5rem 0 0; }
	.wrap { flex-wrap: wrap; }
	.small { font-size: 0.85rem; padding: 0.25rem 0.6rem; margin-top: 0.5rem; }
	p { margin: 0; }
</style>
