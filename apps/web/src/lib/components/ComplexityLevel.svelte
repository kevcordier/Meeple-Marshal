<script lang="ts">
	import { t } from '#lib/i18n/index.svelte.ts';
	import { COMPLEXITIES, complexityRank, type Complexity } from '@meeple-marshal/shared';

	/** Complexity level of a game: colored dots (green / amber / red) followed by its label */
	let { level }: { level: Complexity } = $props();
	const rank = $derived(complexityRank(level));
	const label = $derived(t(`game.complexity.${level}`));
</script>

<span class="complexity complexity-{level}" title="{t('game.facts.complexity')}: {label}">
	<span class="dots" aria-hidden="true"
		>{'●'.repeat(rank + 1)}<span class="off">{'●'.repeat(COMPLEXITIES.length - rank - 1)}</span></span
	>
	<span class="sr-only">{t('game.facts.complexity')}:</span>
	{label}
</span>

<style>
	.complexity {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
	}
	.dots {
		letter-spacing: 0.1em;
		font-size: 0.7rem;
	}
	.dots .off { opacity: 0.25; }
	.complexity-light .dots { color: #2e9e5b; }
	.complexity-medium .dots { color: #d08a00; }
	.complexity-hard .dots { color: #c8402f; }
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
