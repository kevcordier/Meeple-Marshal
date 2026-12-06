<script lang="ts">
	import { t, tn } from '#lib/i18n/index.svelte.ts';
	import { md } from '#lib/markdown.ts';
	import { roundDrawReplace, roundDrawResolve, type RoundDrawDef, type RoundDrawState } from '@meeple-marshal/shared';

	/**
	 * Cards dealt at each round of a card-deck automa (`automa.yml` → `roundDraw`, Arnak's rival objectives): mark who
	 * completed each one first, replace an open one; the automa's points add up over the game.
	 */
	let { def, state = $bindable() }: { def: RoundDrawDef; state: RoundDrawState } = $props();

	const cardOf = (id: string) => def.cards.find((c) => c.id === id);
</script>

<section class="stack round-draw">
	<div class="row">
		<strong>{def.label}</strong>
		<span class="muted">{t('solo.draw.round', { n: state.round })}</span>
		<span class="points">{tn('solo.draw.points', state.points)}</span>
	</div>
	{#if def.intro}<div class="muted md">{@html md(def.intro)}</div>{/if}
	<div class="grid">
		{#each state.dealt as d (d.id)}
			{@const c = cardOf(d.id)}
			<article class="card" class:done={d.status !== 'open'}>
				<h4>{c?.title}</h4>
				<div class="md">{@html md(c?.text ?? '')}</div>
				{#if d.status === 'open'}
					<div class="row">
						<button onclick={() => (state = roundDrawResolve(def, state, d.id, 'automa'))}>
							{t('solo.draw.automaFirst', { points: def.points })}
						</button>
						<button class="ghost" onclick={() => (state = roundDrawResolve(def, state, d.id, 'player'))}>
							{t('solo.draw.playerFirst')}
						</button>
						{#if state.pool.length}
							<button class="ghost" onclick={() => (state = roundDrawReplace(state, d.id, Math.random))}>{t('solo.draw.replace')}</button>
						{/if}
					</div>
				{:else}
					<div class="row">
						<span class="muted">{d.status === 'automa' ? t('solo.draw.byAutoma', { points: def.points }) : t('solo.draw.byPlayer')}</span>
						<button class="ghost" onclick={() => (state = roundDrawResolve(def, state, d.id, 'open'))}>{t('solo.draw.undo')}</button>
					</div>
				{/if}
			</article>
		{/each}
	</div>
</section>

<style>
	.round-draw h4 { margin: 0 0 0.25rem; }
	.md :global(p) { margin: 0 0 0.5rem; }
	.points { font-weight: 600; }
	.done { opacity: 0.6; }
</style>
