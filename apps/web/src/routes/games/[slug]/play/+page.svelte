<script lang="ts">
	import { page } from '$app/state';
	import GameConfigForm from '#lib/components/GameConfigForm.svelte';
	import GameInProgress from '#lib/components/GameInProgress.svelte';
	import SetupChecklist from '#lib/components/SetupChecklist.svelte';
	import { t } from '#lib/i18n/index.svelte.ts';
	import {
		clearSession,
		lastColors,
		lastPlayers,
		loadSession,
		rememberPlayers,
		saveSession,
		sessionPhase,
		type GameSession
	} from '#lib/session.ts';
	import { defaultColor } from '#lib/colors.ts';
	import { untrack } from 'svelte';
	import type { PageProps } from './$types';

	/**
	 * A game from start to finish: players and choices → setup checklist (optional) → game in progress.
	 * The session is saved in the browser, so "Continue the game" resumes at the right step.
	 */
	let { data }: PageProps = $props();
	const game = $derived(data.game);
	const initial = untrack(() => data.game);

	let session = $state<GameSession | undefined>(loadSession(initial.slug));

	// ---- Step 1 draft (players, expansions, choices), prefilled with the last players
	// `?players=N` comes from the random picker
	const clampPlayers = (n: number) => Math.min(initial.players.max, Math.max(initial.players.min, n));
	function defaultNames(): string[] {
		const previous = lastPlayers();
		const count = clampPlayers(Number(page.url.searchParams.get('players')) || previous.length || 2);
		return Array.from({ length: count }, (_, i) => previous[i] ?? t('common.player', { n: i + 1 }));
	}
	/** Last game's colours, completed with distinct defaults (only the first entries are used) */
	function defaultColors(): string[] {
		const previous = lastColors();
		return Array.from({ length: initial.players.max }, (_, i) => previous[i] ?? defaultColor(i));
	}
	let names = $state(defaultNames());
	let colors = $state(defaultColors());
	let expansions = $state<string[]>([]);
	let choices = $state<Record<string, string[]>>({});
	/** Draft restored from a session: keep its expansions instead of the owned ones */
	let restored = $state(false);

	const phase = $derived(session ? sessionPhase(session) : 'config');
	const steps = $derived([
		{ id: 'config', label: t('play.stepMode') },
		...(game.setup ? [{ id: 'setup', label: t('play.stepSetup') }] : []),
		{ id: 'playing', label: t('play.stepPlay') }
	]);
	const stepIndex = $derived(steps.findIndex((s) => s.id === phase));

	// Saved on every change: the game survives a reload or the device going to sleep
	$effect(() => {
		if (session) saveSession(session);
	});

	function create(request: { choices: Record<string, (string | null)[]>; skipSetup: boolean }) {
		const players = names.map((n, i) => n.trim() || t('common.player', { n: i + 1 }));
		const playerColors = players.map((_, i) => colors[i] ?? defaultColor(i));
		rememberPlayers(players, playerColors);
		session = {
			slug: game.slug,
			phase: 'setup',
			setup: { choices: request.choices, done: [] },
			players,
			colors: playerColors,
			first: 0,
			current: 0,
			passed: [],
			round: 1,
			startedAt: Date.now(),
			pausedMs: 0,
			expansions: [...expansions]
		};
		if (request.skipSetup) start();
	}

	/** Setup done (or skipped): the game and its timer start now */
	function start() {
		if (!session) return;
		session.phase = 'playing';
		session.startedAt = Date.now();
		session.pausedMs = 0;
	}

	/** Back from the setup checklist to step 1, keeping what was entered */
	function backToConfig() {
		if (!session) return;
		names = [...session.players];
		colors = [...(session.colors ?? colors)];
		expansions = [...session.expansions];
		choices = Object.fromEntries(
			Object.entries(session.setup?.choices ?? {}).map(([id, slots]) => [id, slots.map((s) => s ?? '')])
		);
		restored = true;
		clearSession(game.slug);
		session = undefined;
	}

	function newGame() {
		if (session && !session.endedAt && !confirm(t('play.confirmNew'))) return;
		clearSession(game.slug);
		session = undefined;
		names = defaultNames();
		colors = defaultColors();
		restored = false;
		choices = {};
	}
</script>

<ol class="stepper" aria-label={t('play.steps')}>
	{#each steps as step, i (step.id)}
		<li class:active={i === stepIndex} class:past={i < stepIndex} aria-current={i === stepIndex ? 'step' : undefined}>
			<span class="num">{i + 1}</span>{step.label}
		</li>
	{/each}
</ol>

{#if !session}
	<GameConfigForm {game} bind:names bind:colors bind:expansions bind:choices keepSelection={restored} onsubmit={create} />
{:else if phase === 'setup' && game.setup && session.setup}
	<SetupChecklist
		{game}
		players={session.players}
		colors={session.colors}
		expansions={session.expansions}
		bind:progress={session.setup}
		bind:modules={session.modules}
		onstart={start}
		onback={backToConfig}
	/>
{:else}
	<GameInProgress {game} supported={data.supported} bind:session={() => session!, (v) => (session = v)} onnew={newGame} />
{/if}

<style>
	.stepper {
		list-style: none;
		padding: 0;
		margin: 0 0 1rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.25rem;
		font-size: 0.9rem;
		color: var(--muted);
	}
	.stepper li { display: flex; align-items: center; gap: 0.4rem; }
	.num {
		width: 1.5rem;
		height: 1.5rem;
		display: grid;
		place-items: center;
		border-radius: 999px;
		border: 1px solid currentColor;
		font-size: 0.8rem;
		font-weight: 600;
	}
	.stepper .past { color: var(--accent); }
	.stepper .active { color: var(--text); font-weight: 600; }
	.stepper .active .num { background: var(--accent); border-color: var(--accent); color: var(--accent-contrast); }
</style>
