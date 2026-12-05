<script lang="ts">
	import { navigating } from '$app/state';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { loading } from '#lib/loading.svelte.ts';

	const active = $derived(navigating.to !== null || loading.count > 0);
</script>

{#if active}
	<div class="loading-bar" role="progressbar" aria-label={t('app.loading')}></div>
{/if}

<style>
	.loading-bar {
		position: fixed;
		inset: 0 0 auto 0;
		height: 3px;
		z-index: 1000;
		overflow: hidden;
		pointer-events: none;
		/* Short requests finish before the bar shows: no flicker */
		opacity: 0;
		animation: appear 0s 200ms forwards;
	}
	.loading-bar::before {
		content: '';
		position: absolute;
		inset: 0;
		width: 40%;
		background: var(--accent);
		animation: slide 1.2s ease-in-out infinite;
	}
	@keyframes appear {
		to {
			opacity: 1;
		}
	}
	@keyframes slide {
		from {
			transform: translateX(-100%);
		}
		to {
			transform: translateX(250%);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.loading-bar::before {
			width: 100%;
			animation: none;
		}
	}
</style>
