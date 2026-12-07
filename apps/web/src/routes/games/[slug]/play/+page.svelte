<script lang="ts">
	import { page } from '$app/state';
	import GameConfigForm from '#lib/components/GameConfigForm.svelte';
	import GameInProgress from '#lib/components/GameInProgress.svelte';
	import SetupChecklist from '#lib/components/SetupChecklist.svelte';
	import { t } from '#lib/i18n/index.svelte.ts';
	import {
		clearSession,
		humanCount,
		lastColors,
		lastPlayers,
		loadSession,
		rememberPlayers,
		saveSession,
		sessionPhase,
		sessionSlugs,
		type AutomaOptions,
		type GameSession
	} from '#lib/session.ts';
	import { defaultColor } from '#lib/colors.ts';
	import { knownPlayers } from '#lib/knownPlayers.svelte.ts';
	import { automaPlays } from '@meeple-marshal/shared';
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
	const known = knownPlayers();
	let colors = $state(defaultColors());
	/** Automa seats in the turn order, aligned with `names` (seated by the form when the automa is on) */
	let bots = $state<boolean[]>([]);
	let expansions = $state<string[]>([]);
	let choices = $state<Record<string, string[]>>({});
	/** Items each player takes on a `maxPerPlayer` step (several characters per player) */
	let counts = $state<Record<string, number[]>>({});
	/** Setup filters (filter id → option ids kept); a filter absent = all its options kept */
	let filters = $state<Record<string, string[]>>({});
	/** Wanted total setup difficulty (games whose pools carry difficulties); absent bound = none */
	let difficulty = $state<{ min?: number; max?: number }>({});
	/** Target score (score.yml → rounds.targets); absent = `rounds.target` */
	let target = $state<number>();
	/** Automa played or not, and its options: on by default */
	const defaultAutoma = (): { on: boolean; options: AutomaOptions } => ({ on: true, options: { counts: {} } });
	let automa = $state(defaultAutoma());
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

	function create(request: { choices: Record<string, (string | null)[]>; counts: Record<string, number[]>; skipSetup: boolean }) {
		// One game in progress per browser: ending another one is the players' call
		const others = sessionSlugs().filter((s) => s !== game.slug);
		if (others.length) {
			const other = loadSession(others[0]);
			if (!confirm(t('play.confirmReplace', { name: other?.name ?? others[0] }))) return;
			others.forEach(clearSession);
		}
		const players = names.map((n, i) => n.trim() || t('common.player', { n: i + 1 }));
		const playerColors = players.map((_, i) => colors[i] ?? defaultColor(i));
		const seats = players.map((_, i) => !!bots[i]);
		// the next game is prefilled with the human players only
		rememberPlayers(players.filter((_, i) => !seats[i]), playerColors.filter((_, i) => !seats[i]));
		// Set up in the game mode step only when the game's automa can be played with this many players
		const own = game.automas?.find((a) => !a.module);
		const humans = humanCount({ players, bots: seats });
		const automaSetup = own && automaPlays(own, humans, expansions) ? $state.snapshot(automa) : undefined;
		session = {
			slug: game.slug,
			name: game.name,
			thumbnail: game.thumbnail,
			hasTheme: game.hasTheme,
			phase: 'setup',
			setup: { choices: request.choices, counts: request.counts, filters: $state.snapshot(filters), difficulty: $state.snapshot(difficulty), done: [] },
			players,
			colors: playerColors,
			...(seats.some(Boolean) && { bots: seats }),
			first: 0,
			current: 0,
			passed: [],
			round: 1,
			startedAt: Date.now(),
			pausedMs: 0,
			expansions: [...expansions],
			automaSetup,
			...(target !== undefined && { target })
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
		bots = [...(session.bots ?? [])];
		expansions = [...session.expansions];
		if (session.automaSetup) automa = structuredClone($state.snapshot(session.automaSetup));
		choices = Object.fromEntries(
			Object.entries(session.setup?.choices ?? {}).map(([id, slots]) => [id, slots.map((s) => s ?? '')])
		);
		counts = structuredClone($state.snapshot(session.setup?.counts ?? {}));
		filters = structuredClone($state.snapshot(session.setup?.filters ?? {}));
		difficulty = { ...session.setup?.difficulty };
		target = session.target;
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
		bots = [];
		restored = false;
		choices = {};
		counts = {};
		filters = {};
		difficulty = {};
		target = undefined;
		automa = defaultAutoma();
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
	<GameConfigForm {game} known={known.names} bind:names bind:colors bind:bots bind:expansions bind:choices bind:counts bind:filters bind:difficulty bind:target bind:automa keepSelection={restored} onsubmit={create} />
{:else if phase === 'setup' && game.setup && session.setup}
	<SetupChecklist
		{game}
		players={session.players.filter((_, i) => !session!.bots?.[i])}
		colors={session.colors?.filter((_, i) => !session!.bots?.[i])}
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
