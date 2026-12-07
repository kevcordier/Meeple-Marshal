<script lang="ts">
	/**
	 * Feature tour shown once, on the first visit in this browser (remembered in localStorage).
	 */
	import { onMount } from 'svelte';
	import { t } from '#lib/i18n/index.svelte.ts';

	const KEY = 'mm:welcomeSeen';
	const slides = [
		{ img: '/welcome/home.jpg', title: 'welcome.find.title', text: 'welcome.find.text' },
		{ img: '/welcome/game.jpg', title: 'welcome.rules.title', text: 'welcome.rules.text' },
		{ img: '/welcome/setup.jpg', title: 'welcome.setup.title', text: 'welcome.setup.text' },
		{ img: '/welcome/play.jpg', title: 'welcome.play.title', text: 'welcome.play.text' },
		{ img: '/welcome/score.jpg', title: 'welcome.score.title', text: 'welcome.score.text' }
	] as const;

	let dialog = $state<HTMLDialogElement>();
	let index = $state(0);
	const slide = $derived(slides[index]);
	const last = $derived(index === slides.length - 1);

	onMount(() => {
		if (!localStorage.getItem(KEY)) dialog?.showModal();
	});

	/** Reopens the tour from the start (footer link) */
	export function open() {
		index = 0;
		dialog?.showModal();
	}

	// Any way of closing (button, Escape, backdrop) counts as seen
	function onClose() {
		localStorage.setItem(KEY, '1');
	}
	function onDialogClick(e: MouseEvent) {
		if (e.target === dialog) dialog?.close();
	}
</script>

<dialog bind:this={dialog} onclick={onDialogClick} onclose={onClose} aria-labelledby="welcome-title">
	<div class="panel">
		<header>
			<h2 id="welcome-title">{t('welcome.title')}</h2>
			<button type="button" class="close" onclick={() => dialog?.close()} aria-label={t('welcome.close')}>✕</button>
		</header>
		<p class="intro">{t('welcome.intro')}</p>
		<figure aria-live="polite">
			<img src={slide.img} alt="" width="900" height="534" />
			<figcaption>
				<strong>{t(slide.title)}</strong>
				<span>{t(slide.text)}</span>
			</figcaption>
		</figure>
		<footer>
			<div class="dots">
				{#each slides as s, i (s.img)}
					<button
						type="button"
						class="dot"
						aria-label={t(s.title)}
						aria-current={i === index ? 'step' : undefined}
						onclick={() => (index = i)}
					></button>
				{/each}
			</div>
			<button type="button" class="ghost" disabled={index === 0} onclick={() => index--}>{t('welcome.prev')}</button>
			{#if last}
				<button type="button" onclick={() => dialog?.close()}>{t('welcome.start')}</button>
			{:else}
				<button type="button" onclick={() => index++}>{t('welcome.next')}</button>
			{/if}
		</footer>
	</div>
</dialog>

<style>
	dialog {
		width: min(720px, calc(100vw - 2rem));
		max-height: calc(100vh - 2rem);
		margin: auto;
		padding: 0;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--text);
		box-shadow: 0 12px 40px rgb(0 0 0 / 0.2);
	}
	dialog::backdrop { background: rgb(0 0 0 / 0.45); }
	.panel { display: grid; gap: 0.75rem; padding: 1rem 1.25rem 1.25rem; }
	header { display: flex; align-items: start; justify-content: space-between; gap: 1rem; }
	h2 { margin: 0; font-size: 1.3rem; }
	.intro { margin: 0; color: var(--muted); }
	.close {
		flex: none;
		padding: 0.2rem 0.5rem;
		border: none;
		background: none;
		color: var(--text);
		font-size: 1.1rem;
		line-height: 1;
		cursor: pointer;
	}
	figure { display: grid; gap: 0.5rem; margin: 0; }
	img {
		width: 100%;
		height: auto;
		aspect-ratio: 900 / 534;
		object-fit: cover;
		object-position: top;
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}
	figcaption { display: grid; gap: 0.25rem; align-content: start; min-height: 4.5em; }
	footer { display: flex; align-items: center; gap: 0.5rem; }
	.dots { display: flex; gap: 0.25rem; margin-right: auto; }
	.dot {
		width: 24px;
		height: 24px;
		padding: 0;
		border: none;
		background: radial-gradient(circle, var(--border) 5px, transparent 6px);
		cursor: pointer;
	}
	.dot[aria-current='step'] { background: radial-gradient(circle, var(--accent) 5px, transparent 6px); }
</style>
