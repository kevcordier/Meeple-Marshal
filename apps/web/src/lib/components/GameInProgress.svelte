<script lang="ts">
	import AutomaPanel from '#lib/components/AutomaPanel.svelte';
	import RoundTracker from '#lib/components/RoundTracker.svelte';
	import RuleSearch from '#lib/components/RuleSearch.svelte';
	import { t, tn } from '#lib/i18n/index.svelte.ts';
	import { md } from '#lib/markdown.ts';
	import { colorStyle } from '#lib/colors.ts';
	import { goto } from '$app/navigation';
	import {
		elapsedMs,
		formatClock,
		humanCount,
		newTracker,
		nextPlayer,
		roundOrder,
		saveSession,
		type GameSession
	} from '#lib/session.ts';
	import { untrack } from 'svelte';
	import { automaPlays, matches, type GameDetail, type PlayAction, type RuleSearchHit, type RuleSection } from '@meeple-marshal/shared';

	/**
	 * Last step of a game: timer, turn order, rule search, automa, and either the live round scores
	 * (score.yml → `rounds`, which then drive the round counter) or the game aids of play.yml.
	 */
	let {
		game,
		session = $bindable(),
		supported = true,
		onnew
	}: {
		game: GameDetail;
		session: GameSession;
		/** False for a game only known from BGG (no `games/` folder): no rules to search, no game aids to suggest */
		supported?: boolean;
		/** Abandon / leave this game and start a new one */
		onnew: () => void;
	} = $props();

	// ---- Automa: the one brought by a module (scenario) drawn at setup, else the game's own; none when it was turned
	// off in the game mode step or cannot be played with this many players (Arnak's rival: solo only)
	const automaChoice = $derived.by(() => {
		if (session.automaSetup?.on === false) return undefined;
		const choice =
			game.automas?.find((a) => a.module && session.modules?.includes(a.module)) ?? game.automas?.find((a) => !a.module);
		return choice && automaPlays(choice, humanCount(session), session.expansions) ? choice : undefined;
	});

	// ---- Timer
	let now = $state(Date.now());
	$effect(() => {
		const id = setInterval(() => (now = Date.now()), 1000);
		return () => clearInterval(id);
	});
	const elapsed = $derived(elapsedMs(session, now));

	function togglePause() {
		if (session.endedAt) return;
		if (session.pausedAt) {
			session.pausedMs += Date.now() - session.pausedAt;
			session.pausedAt = undefined;
		} else {
			session.pausedAt = Date.now();
		}
	}

	// Keep the screen on during the game (tablet lying on the table)
	$effect(() => {
		if (session.endedAt || !('wakeLock' in navigator)) return;
		let lock: WakeLockSentinel | undefined;
		const request = () => {
			if (document.visibilityState === 'visible') navigator.wakeLock.request('screen').then((l) => (lock = l), () => {});
		};
		request();
		document.addEventListener('visibilitychange', request);
		return () => {
			document.removeEventListener('visibilitychange', request);
			lock?.release();
		};
	});

	// ---- Live round scores: state kept in the session (one draft per player, fixed player list)
	untrack(() => {
		if (!game.score?.rounds) return;
		if (!session.tracker) session.tracker = newTracker(session.players.length);
		else if (session.tracker.draft.length !== session.players.length) {
			session.tracker.draft = session.players.map((_, i) => session.tracker!.draft[i] ?? {});
		}
	});
	const tracked = $derived(!!game.score?.rounds && !!session.tracker);

	// ---- Turn order, turns and rounds
	const order = $derived(roundOrder(session));
	const allPassed = $derived(session.passed.length >= session.players.length);
	const rounds = $derived(game.play?.rounds);
	const lastRound = $derived(!!rounds && session.round >= rounds);

	function nextTurn() {
		const next = nextPlayer(session);
		if (next !== undefined) session.current = next;
	}

	function pass() {
		if (session.passed.includes(session.current)) return;
		session.passed.push(session.current);
		nextTurn();
	}

	function togglePassed(i: number) {
		session.passed = session.passed.includes(i) ? session.passed.filter((p) => p !== i) : [...session.passed, i];
		if (i === session.current && session.passed.includes(i)) nextTurn();
	}

	function nextRound() {
		session.round++;
		session.passed = [];
		if (game.play?.rotateFirstPlayer) session.first = (session.first + 1) % session.players.length;
		session.current = session.first;
	}

	/** The last round was reopened in the score tracker: back to that round */
	function previousRound() {
		if (session.round <= 1) return;
		session.round--;
		session.passed = [];
		const n = session.players.length;
		if (game.play?.rotateFirstPlayer) session.first = (session.first - 1 + n) % n;
		session.current = session.first;
	}

	function makeFirst(i: number) {
		session.first = i;
		session.current = i;
	}

	// ---- End of the game
	function end() {
		const at = Date.now();
		if (session.pausedAt) {
			session.pausedMs += at - session.pausedAt;
			session.pausedAt = undefined;
		}
		session.endedAt = at;
	}

	/** End of a tracked game: stop the timer and record the totals on the score sheet */
	function finish() {
		end();
		saveSession($state.snapshot(session)); // saved now: the page is left before the save effect runs
		goto(`/games/${game.slug}/score?from=play`);
	}

	function reopen() {
		if (!session.endedAt) return;
		session.pausedMs += Date.now() - session.endedAt; // time spent "ended" does not count
		session.endedAt = undefined;
	}

	// ---- Game aids (play.yml), filtered by player count and expansions
	/** Human players: the automa seats do not count for the game aids nor the automa deck */
	const players = $derived(humanCount(session));
	const turnSteps = $derived(game.play?.turn.filter((s) => matches(s.when, players, session.expansions)) ?? []);
	const actionGroups = $derived.by(() => {
		const groups = new Map<string, PlayAction[]>();
		for (const a of game.play?.actions ?? []) {
			if (!matches(a.when, players, session.expansions)) continue;
			const tag = a.tag ?? '';
			groups.set(tag, [...(groups.get(tag) ?? []), a]);
		}
		return [...groups];
	});

	// ---- Rule search: the section found is shown in place
	let rule = $state<RuleSection>();
	const selectRule = (hit: RuleSearchHit) => (rule = game.rules.find((r) => r.id === hit.id));
	const rulesHref = (id: string) =>
		`/games/${game.slug}${session.modules ? `?modules=${encodeURIComponent(session.modules.join(','))}` : ''}#${id}`;
</script>

<div class="top">
	<section class="card stack status" class:paused={!!session.pausedAt} class:ended={!!session.endedAt}>
		<span class="muted label">{session.endedAt ? t('play.ended') : session.pausedAt ? t('play.paused') : t('play.elapsed')}</span>
		<span class="clock">{formatClock(elapsed)}</span>
		{#if !session.endedAt}
			<div class="row">
				<button class="ghost" onclick={togglePause}>{session.pausedAt ? t('play.resume') : t('play.pause')}</button>
				<button onclick={end}>{t('play.end')}</button>
			</div>
		{:else}
			<p>{tn('play.roundsPlayed', session.round)}</p>
			<div class="row">
				{#if game.score}
					<a class="button" href="/games/{game.slug}/score?from=play">{t('play.toScore')}</a>
				{:else}
					<a class="button" href="/games/{game.slug}/history?from=play">{t('play.logPlay')}</a>
				{/if}
				<button class="ghost" onclick={reopen}>{t('play.reopen')}</button>
			</div>
		{/if}
		<button class="ghost small" onclick={onnew}>{t('play.newGame')}</button>
	</section>

	<section class="card stack turn-order">
		<div class="row between">
			<h2>{rounds ? t('play.roundOf', { n: session.round, total: rounds }) : t('play.round', { n: session.round })}</h2>
			{#if !session.endedAt && !lastRound && !tracked}
				<button class:ghost={!allPassed} onclick={nextRound}>{t('play.nextRound')}</button>
			{/if}
		</div>
		<ol class="players">
			{#each order as i, pos (i)}
				{@const name = session.players[i]}
				{@const passed = session.passed.includes(i)}
				{@const current = i === session.current && !allPassed && !session.endedAt}
				<li class:current class:passed>
					<button class="ghost who" onclick={() => (session.current = i)} aria-current={current ? 'true' : undefined}>
						<span class="pos" style={colorStyle(session.colors?.[i])}>{pos + 1}</span>
						<span class="name">{#if session.bots?.[i]}<span class="bot" title={t('play.automaSeat')}>🤖</span>{/if}{name}</span>
						{#if pos === 0}<span class="badge">{t('play.firstPlayer')}</span>{/if}
						{#if passed}<span class="badge muted">{t('play.passed')}</span>{/if}
					</button>
					<label class="row pass" title={t('play.pass')}>
						<input type="checkbox" checked={passed} onchange={() => togglePassed(i)} />
						<span class="muted">{t('play.pass')}</span>
					</label>
					{#if pos !== 0}
						<button class="ghost icon" onclick={() => makeFirst(i)} title={t('play.makeFirst', { name })} aria-label={t('play.makeFirst', { name })}>★</button>
					{/if}
				</li>
			{/each}
		</ol>
		{#if !session.endedAt}
			{#if allPassed}
				<p class="muted" role="status">{lastRound ? t('play.allPassedLast') : t('play.allPassed')}</p>
			{:else}
				<div class="row">
					<strong role="status">{t('play.turnOf', { name: session.players[session.current] })}</strong>
					<button onclick={nextTurn}>{t('play.nextPlayer')}</button>
					<button class="ghost" onclick={pass}>{t('play.pass')}</button>
				</div>
			{/if}
		{/if}
	</section>
</div>

{#if tracked}
	<RoundTracker
		{game}
		players={session.players}
		colors={session.colors}
		chosenTarget={session.target}
		bind:tracker={() => session.tracker!, (v) => (session.tracker = v)}
		readonly={!!session.endedAt}
		onround={nextRound}
		onundo={previousRound}
		onfinish={finish}
	/>
{/if}

{#if game.rules.length}
	<RuleSearch slug={game.slug} modules={session.modules} onselect={selectRule} />
{/if}
{#if rule}
	<article class="card rule" lang={game.rulesLocale}>
		<div class="row between">
			<h3>{rule.title}</h3>
			<div class="row">
				<a href={rulesHref(rule.id)}>{t('play.fullRules')}</a>
				<button class="ghost icon" onclick={() => (rule = undefined)} aria-label={t('play.close')}>✕</button>
			</div>
		</div>
		{@html md(rule.markdown)}
	</article>
{/if}

{#if automaChoice}
	<section class="card stack">
		<h2>{t('play.automa')}</h2>
		{#key automaChoice.module}
			<AutomaPanel slug={game.slug} expansions={session.expansions} module={automaChoice.module} {players} preset={session.automaSetup?.options} bind:progress={session.automa} />
		{/key}
	</section>
{/if}

{#if tracked}
	<!-- the live round scores above replace the game aids -->
{:else if game.play}
	<div class="aids" lang={game.locale}>
		{#if turnSteps.length}
			<section class="card">
				<h2>{t('play.turnSteps')}</h2>
				<ol class="steps">
					{#each turnSteps as step (step.id)}
						<li><strong>{step.title}</strong>{@html md(step.text)}</li>
					{/each}
				</ol>
			</section>
		{/if}
		{#if actionGroups.length}
			<section class="card">
				<h2>{t('play.actions')}</h2>
				{#each actionGroups as [tag, actions] (tag)}
					{#if tag}<h3 class="tag">{tag}</h3>{/if}
					<ul class="actions">
						{#each actions as action (action.id)}
							<li>
								<details>
									<summary>{action.title}</summary>
									{@html md(action.text)}
								</details>
							</li>
						{/each}
					</ul>
				{/each}
			</section>
		{/if}
	</div>
{:else if supported}
	<p class="muted hint">{@html t('play.noAids', { path: `games/${game.slug}/play.yml` })}</p>
{/if}

<style>
	h2 { margin: 0; font-size: 1.1rem; }
	h3 { margin: 0; }
	.hint { margin: 1rem 0 0; font-size: 0.9rem; }
	.between { justify-content: space-between; }
	.top { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); margin-bottom: 1rem; }
	.status { align-content: start; justify-items: start; }
	.status p { margin: 0; }
	.label { text-transform: uppercase; font-size: 0.8rem; letter-spacing: 0.05em; }
	.clock { font-size: 3rem; font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1; }
	.paused .clock { opacity: 0.5; }
	.ended .clock { color: var(--accent); }
	.small { font-size: 0.85rem; padding: 0.25rem 0.6rem; border-color: transparent; }
	.players { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.35rem; }
	.players li {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 0.2rem 0.4rem;
	}
	.players li.current { border-color: var(--accent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 25%, transparent); }
	.players .bot { margin-right: 0.3rem; }
	.players li.passed .name { text-decoration: line-through; opacity: 0.6; }
	.who { flex: 1; display: flex; align-items: center; gap: 0.5rem; border: none; color: var(--text); text-align: left; padding: 0.3rem; }
	.pos {
		width: 1.6rem;
		height: 1.6rem;
		flex: none;
		display: grid;
		place-items: center;
		border-radius: 999px;
		background: var(--accent);
		color: var(--accent-contrast);
		font-size: 0.85rem;
		font-weight: 600;
		box-shadow: 0 0 0 1px var(--border);
	}
	.name { font-weight: 600; }
	.pass { display: flex; font-size: 0.8rem; }
	.icon { padding: 0.25rem 0.55rem; }
	.badge {
		padding: 0 0.4rem;
		border-radius: 999px;
		font-size: 0.75rem;
		background: color-mix(in srgb, var(--accent) 15%, transparent);
		color: var(--accent);
	}
	.rule { margin-top: 0.75rem; }
	.top + :global(.tracker) { margin-bottom: 1rem; }
	section.card:not(.status, .turn-order) { margin-top: 1rem; }
	.aids { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); align-items: start; }
	.steps { padding-left: 1.2rem; margin: 0.5rem 0 0; display: grid; gap: 0.4rem; }
	.steps :global(p) { margin: 0.1rem 0 0; }
	.tag { font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); margin-top: 0.75rem; }
	.actions { list-style: none; padding: 0; margin: 0.35rem 0 0; display: grid; gap: 0.25rem; }
	summary { cursor: pointer; font-weight: 600; }
	details :global(p) { margin: 0.25rem 0 0.4rem 1rem; }
</style>
