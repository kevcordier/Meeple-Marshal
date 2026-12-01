<script lang="ts">
	/**
	 * Game description clamped to 3 lines; when it overflows, a button opens the full text in a modal dialog.
	 */
	import { t } from '#lib/i18n/index.svelte.ts';

	let { text, title, lang }: { text: string; title: string; lang?: string } = $props();

	let paragraph = $state<HTMLParagraphElement>();
	let dialog = $state<HTMLDialogElement>();
	/** True when the clamped text hides some content (measured, so it follows resizes and text changes) */
	let overflowing = $state(false);

	$effect(() => {
		const el = paragraph;
		if (!el) return;
		void text;
		const measure = () => (overflowing = el.scrollHeight > el.clientHeight + 1);
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(el);
		return () => observer.disconnect();
	});

	/** A click on the backdrop (outside the panel) closes the dialog */
	function onDialogClick(e: MouseEvent) {
		if (e.target === dialog) dialog?.close();
	}
</script>

<div class="game-description">
	<p class="text clamped" bind:this={paragraph} {lang}>{text}</p>
	{#if overflowing}
		<button type="button" class="link" onclick={() => dialog?.showModal()}>{t('game.description.more')}</button>
	{/if}
</div>

<dialog bind:this={dialog} onclick={onDialogClick} aria-labelledby="game-description-title">
	<div class="panel">
		<header>
			<h2 id="game-description-title" {lang}>{title}</h2>
			<button type="button" class="close" onclick={() => dialog?.close()} aria-label={t('game.description.close')}>✕</button>
		</header>
		<p class="text" {lang}>{text}</p>
	</div>
</dialog>

<style>
	.game-description { display: grid; justify-items: start; gap: 0.25rem; }
	.game-description .text { margin: 0; }
	/* BGG descriptions keep their paragraphs as line breaks */
	.text { white-space: pre-line; }
	.clamped {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		overflow: hidden;
	}
	.link {
		padding: 0;
		border: none;
		background: none;
		color: var(--accent);
		font: inherit;
		text-decoration: underline;
		cursor: pointer;
	}
	dialog {
		width: min(680px, calc(100vw - 2rem));
		max-height: calc(100vh - 4rem);
		margin: auto;
		padding: 0;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--text);
		box-shadow: 0 12px 40px rgb(0 0 0 / 0.2);
	}
	dialog::backdrop { background: rgb(0 0 0 / 0.35); }
	.panel { padding: 1rem 1.25rem 1.25rem; }
	header {
		display: flex;
		align-items: start;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 0.75rem;
	}
	h2 { margin: 0; font-size: 1.3rem; }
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
	.panel .text { margin: 0; line-height: 1.55; }
</style>
