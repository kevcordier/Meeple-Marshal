<script lang="ts">
	import { api } from '#lib/api.ts';
	import { colorStyle } from '#lib/colors.ts';
	import { onLocaleChange, t } from '#lib/i18n/index.svelte.ts';
	import { md } from '#lib/markdown.ts';
	import type { SetupProgress } from '#lib/session.ts';
	import type { GameDetail, PoolItem, ResolvedSetup } from '@meeple-marshal/shared';
	import { untrack } from 'svelte';

	/**
	 * Second step of a new game: the setup draw and its checklist. The players can start the game
	 * at any time (e.g. when the game is already set up on the table).
	 */
	let {
		game,
		players,
		colors = [],
		expansions,
		progress = $bindable(),
		modules = $bindable(),
		onstart,
		onback
	}: {
		game: GameDetail;
		/** Names in turn order */
		players: string[];
		/** Colour id per player, aligned with `players` */
		colors?: string[];
		expansions: string[];
		progress: SetupProgress;
		/** Modules drawn by the setup (the rule search is limited to them) */
		modules?: string[];
		onstart: () => void;
		onback: () => void;
	} = $props();

	let setup = $state<ResolvedSetup>();
	let error = $state('');
	let loading = $state(false);

	const done = $derived(new Set(progress.done));
	/** First step not done yet */
	const current = $derived(setup ? setup.steps.findIndex((s) => !done.has(s.id)) : -1);

	/** Same seed = same draw (reload, language change); no seed = new draw */
	async function generate(seed?: number) {
		error = '';
		loading = true;
		try {
			setup = await api().setup(game.slug, { players: players.length, expansions, seed, choices: progress.choices, counts: progress.counts, filters: progress.filters, difficulty: progress.difficulty });
			if (setup.seed !== progress.seed) progress.done = [];
			progress.seed = setup.seed;
			modules = setup.modules;
		} catch (e) {
			error = (e as Error).message;
		} finally {
			loading = false;
		}
	}

	untrack(() => generate(progress.seed));
	onLocaleChange(() => {
		if (setup) generate(setup.seed);
	});

	function toggle(id: string) {
		progress.done = done.has(id) ? progress.done.filter((d) => d !== id) : [...progress.done, id];
	}

	/** Next: mark the current step as done */
	function next() {
		if (setup && current >= 0) toggle(setup.steps[current].id);
	}

	/** Previous: un-mark the step before the current one (the last one when everything is done) */
	function previous() {
		if (!setup) return;
		const i = current === -1 ? setup.steps.length - 1 : current - 1;
		if (i >= 0) toggle(setup.steps[i].id);
	}

	/** ← / → walk through the steps, unless the user is typing or using a shortcut */
	function onWindowKeydown(e: KeyboardEvent) {
		if (!setup || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
		const el = e.target as HTMLElement;
		if (el.isContentEditable || el.closest('textarea, select, dialog[open], input:not([type="checkbox"])')) return;
		if (e.key === 'ArrowRight' && current >= 0) next();
		else if (e.key === 'ArrowLeft' && current !== 0) previous();
		else return;
		e.preventDefault();
	}

	const stepEls: HTMLElement[] = [];

	// Keep the current step in view whenever it changes
	$effect(() => {
		const i = current;
		if (i < 0) return;
		const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
		stepEls[i]?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' });
	});
</script>

<svelte:window onkeydown={onWindowKeydown} />

{#snippet level(pick: PoolItem)}
	{#if pick.level !== undefined}<span class="badge">{t('setup.level', { n: pick.level })}</span>{/if}
{/snippet}

<div class="actions card row">
	<button onclick={onstart}>{t('play.start')}</button>
	<span class="muted hint">{t('setup.skipHint')}</span>
</div>

{#if error}<p class="error" role="alert">{error}</p>{/if}

{#if setup}
	<p class="muted">
		{t('setup.progress', { done: done.size, total: setup.steps.length })}
		{#if setup.difficulty !== undefined}· {t('setup.totalDifficulty', { n: setup.difficulty })}{/if}
	</p>
	<ol class="stack steps">
		{#each setup.steps as step, i (step.id)}
			<li class="card step" bind:this={stepEls[i]} class:current={i === current} class:done={done.has(step.id)} aria-current={i === current ? 'step' : undefined}>
				<label class="row">
					<input type="checkbox" checked={done.has(step.id)} onchange={() => toggle(step.id)} />
					<strong>{step.title}</strong>
				</label>
				{@html md(step.text)}
				{#if step.picksByPlayer}
					<ul class="picks">
						{#each step.picksByPlayer as picks, p (p)}
							<li>
								{#if colors[p]}<span class="dot" style={colorStyle(colors[p])}></span>{/if}
								<span class="muted">{players[p] ? t('setup.namePicks', { name: players[p] }) : t('setup.playerPicks', { n: p + 1 })}</span>
								{#each picks as pick, k (pick.id)}
									<strong>{pick.name}</strong>{@render level(pick)}{#if step.chosen?.[step.picksByPlayer.slice(0, p).flat().length + k]}<span class="badge">{t('setup.chosen')}</span>{/if}{#if pick.description}<span class="muted"> — {pick.description}</span>{/if}
								{/each}
							</li>
						{/each}
					</ul>
				{:else if step.picks}
					<ul class="picks">
						{#each step.picks as pick, k (pick.id)}
							<li><strong>{pick.name}</strong>{@render level(pick)}{#if step.chosen?.[k]}<span class="badge">{t('setup.chosen')}</span>{/if}{#if pick.description}<span class="muted"> — {pick.description}</span>{/if}</li>
						{/each}
					</ul>
				{/if}
			</li>
		{/each}
	</ol>
	<div class="row">
		<button onclick={onstart}>{t('play.start')}</button>
		<button class="ghost" onclick={onback}>{t('setup.backToConfig')}</button>
	</div>
	<footer class="nav card row">
		<button class="ghost" onclick={previous} disabled={current === 0} aria-keyshortcuts="ArrowLeft">{t('setup.previous')}</button>
		<span class="muted hint keys">{t('setup.keysHint')}</span>
		{#if current === -1}
			<button onclick={onstart}>{t('play.start')}</button>
		{:else}
			<button onclick={next} aria-keyshortcuts="ArrowRight">{t('setup.next')}</button>
		{/if}
	</footer>
{:else if loading}
	<p class="muted">…</p>
{/if}

<style>
	.actions {
		position: sticky;
		top: 0.5rem;
		z-index: 1;
		margin-bottom: 0.75rem;
		box-shadow: 0 2px 8px color-mix(in srgb, var(--text) 10%, transparent);
	}
	.hint { font-size: 0.9rem; }
	.nav {
		position: sticky;
		bottom: 0.5rem;
		z-index: 1;
		justify-content: space-between;
		margin-top: 0.75rem;
		box-shadow: 0 -2px 8px color-mix(in srgb, var(--text) 10%, transparent);
	}
	.steps { list-style: none; padding: 0; }
	.step.current { border-color: var(--accent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 25%, transparent); }
	.step.done { opacity: 0.55; }
	.picks { margin: 0.25rem 0 0; }
	.dot {
		display: inline-block;
		width: 0.75rem;
		height: 0.75rem;
		margin-right: 0.3rem;
		border-radius: 999px;
		vertical-align: middle;
		box-shadow: 0 0 0 1px var(--border);
	}
	.badge {
		margin-left: 0.4rem;
		padding: 0 0.4rem;
		border-radius: 999px;
		font-size: 0.75rem;
		background: color-mix(in srgb, var(--accent) 15%, transparent);
		color: var(--accent);
	}
	/* Phones: stay above the fixed bottom tab bar of the layout (48px + safe area) */
	@media (max-width: 640px) {
		.nav { bottom: calc(3.5rem + env(safe-area-inset-bottom)); }
		.keys { display: none; }
	}
</style>
