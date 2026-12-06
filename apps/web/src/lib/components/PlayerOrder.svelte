<script lang="ts">
	import { colorStyle, defaultColor, PLAYER_COLORS } from '#lib/colors.ts';
	import PlayerNameField from '#lib/components/PlayerNameField.svelte';
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { Snippet } from 'svelte';

	/**
	 * Player names in turn order, each with a colour (several players may share one: teams).
	 * `colors[i]` belongs to `players[i]`: both lists move together, and so does `bots` (automa seats: shown with a
	 * robot badge, never removed here, not counted in `min` / `max`).
	 */
	let {
		players = $bindable(),
		colors = $bindable(),
		bots = $bindable([]),
		min,
		max,
		onreorder,
		extra,
		known = []
	}: {
		players: string[];
		colors: string[];
		/** Automa seats (`bots[i]` for `players[i]`); missing entries are human players */
		bots?: boolean[];
		/** Human players bounds */
		min: number;
		max: number;
		/** New order as old indices (`indices[newIndex] = oldIndex`), so per-player data can follow */
		onreorder?: (indices: number[]) => void;
		/** Per-player fields shown next to the name (e.g. the character chosen by that player) */
		extra?: Snippet<[number]>;
		/** Player names already used (the account's): human names are picked in a list, or typed when new */
		known?: string[];
	} = $props();


	/** Player whose colour palette is open */
	let picking = $state<number>();

	/** Applies the same reordering to names and colours */
	function reorder(indices: number[]) {
		const names = indices.map((i) => players[i]);
		const cols = indices.map((i) => colors[i] ?? defaultColor(i));
		const robots = indices.map((i) => !!bots[i]);
		players = names;
		colors = cols;
		bots = robots;
		picking = undefined;
		onreorder?.(indices);
	}

	function move(i: number, delta: number) {
		const j = i + delta;
		if (j < 0 || j >= players.length) return;
		const idx = players.map((_, k) => k);
		[idx[i], idx[j]] = [idx[j], idx[i]];
		reorder(idx);
	}

	function shuffle() {
		const idx = players.map((_, k) => k);
		for (let i = idx.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[idx[i], idx[j]] = [idx[j], idx[i]];
		}
		reorder(idx);
	}

	/** A new player gets the first colour nobody uses yet */
	function add() {
		const free = PLAYER_COLORS.find((c) => !colors.includes(c.id))?.id ?? defaultColor(players.length);
		colors = [...players.map((_, i) => colors[i] ?? defaultColor(i)), free];
		bots = [...players.map((_, i) => !!bots[i]), false];
		players = [...players, t('common.player', { n: humans + 1 })];
	}

	const humans = $derived(players.filter((_, i) => !bots[i]).length);

	const remove = (i: number) => reorder(players.map((_, k) => k).filter((k) => k !== i));

	function pick(i: number, id: string) {
		const next = players.map((_, k) => colors[k] ?? defaultColor(k));
		next[i] = id;
		colors = next;
		picking = undefined;
	}

	const colorName = (id: string | undefined) => (id ? t(`color.${id}` as 'color.red') : '');
</script>

<ol class="order">
	{#each players as name, i (i)}
		{@const color = colors[i] ?? defaultColor(i)}
		<li class="stack">
			<div class="row line">
				<button
					type="button"
					class="pos"
					style={colorStyle(color)}
					onclick={() => (picking = picking === i ? undefined : i)}
					aria-expanded={picking === i}
					aria-label={`${i + 1}. ${t('play.pickColor', { name, color: colorName(color) })}`}
					title={colorName(color)}>{i + 1}</button
				>
				{#if bots[i]}<span class="bot" title={t('play.automaSeat')} aria-label={t('play.automaSeat')}>🤖</span>{/if}
				<PlayerNameField
					bind:value={players[i]}
					{known}
					taken={players.filter((_, k) => k !== i)}
					free={!!bots[i]}
					label={t('score.playerName', { n: i + 1 })}
				/>
				{#if extra}<span class="extra row">{@render extra(i)}</span>{/if}
				<button type="button" class="ghost icon" onclick={() => move(i, -1)} disabled={i === 0} aria-label={t('play.moveUp', { name })}>↑</button>
				<button type="button" class="ghost icon" onclick={() => move(i, 1)} disabled={i === players.length - 1} aria-label={t('play.moveDown', { name })}>↓</button>
				{#if !bots[i] && humans > min}
					<button type="button" class="ghost icon" onclick={() => remove(i)} aria-label={t('play.remove', { name })}>✕</button>
				{/if}
			</div>
			{#if picking === i}
				<div class="row palette" role="radiogroup" aria-label={t('play.colorOf', { name })}>
					{#each PLAYER_COLORS as c (c.id)}
						<button
							type="button"
							class="swatch"
							role="radio"
							aria-checked={c.id === color}
							style="background: {c.value}"
							title={colorName(c.id)}
							aria-label={colorName(c.id)}
							onclick={() => pick(i, c.id)}
						></button>
					{/each}
				</div>
			{/if}
		</li>
	{/each}
</ol>
<div class="row">
	{#if humans < max}
		<button type="button" class="ghost" onclick={add}>{t('score.addPlayer')}</button>
	{/if}
	{#if players.length > 1}
		<button type="button" class="ghost" onclick={shuffle}>{t('play.shuffleOrder')}</button>
	{/if}
</div>

<style>
	.order { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.4rem; }
	.order li { gap: 0.35rem; }
	.line { flex-wrap: nowrap; }
	.line > :global(input), .line > :global(select) { flex: 1; min-width: 6rem; }
	.extra { flex: 1; gap: 0.35rem; min-width: 0; }
	.extra :global(select) { flex: 1; min-width: 0; }
	/* Narrow screens: the per-player fields go on their own line, under the name */
	@media (max-width: 540px) {
		.line:has(.extra) { flex-wrap: wrap; }
		.extra { order: 10; flex-basis: 100%; padding-left: 2.4rem; }
	}
	.pos {
		width: 1.9rem;
		height: 1.9rem;
		flex: none;
		display: grid;
		place-items: center;
		padding: 0;
		border-radius: 999px;
		border: 2px solid var(--accent);
		background: var(--accent);
		color: var(--accent-contrast);
		font-weight: 600;
		box-shadow: 0 0 0 1px var(--border);
	}
	.palette { padding-left: 2.4rem; gap: 0.35rem; }
	.swatch {
		width: 1.6rem;
		height: 1.6rem;
		padding: 0;
		border-radius: 999px;
		border: 2px solid var(--border);
	}
	.swatch[aria-checked='true'] { outline: 2px solid var(--text); outline-offset: 2px; }
	.bot { flex: none; font-size: 1.1rem; }
	.icon { padding: 0.3rem 0.6rem; }
</style>
