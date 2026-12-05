<script lang="ts">
	import { api } from '#lib/api.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { user } from '#lib/user.svelte.ts';
	import { BGG_IMPORT_STEPS, parseBggId, type BggImport } from '@meeple-marshal/shared';
	import { onDestroy } from 'svelte';

	/** Importing is for admins only: the API refuses the other accounts */
	const isAdmin = $derived(user.account?.role === 'admin');

	/** Delay between two status requests of a running import */
	const POLL_MS = 800;

	let input = $state('');
	const bggId = $derived(parseBggId(input));
	let job = $state<BggImport>();
	let error = $state('');
	const running = $derived(job?.status === 'running');

	let timer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(timer));

	/** Progress of the import, from 0 (queued) to the last step (done) */
	const stepIndex = $derived(job ? BGG_IMPORT_STEPS.indexOf(job.step) : 0);
	const maxStep = BGG_IMPORT_STEPS.length - 1;

	async function follow(id: string) {
		try {
			job = await api().bggImport(id);
		} catch (e) {
			error = (e as Error).message;
			job = undefined;
			return;
		}
		if (job.status === 'running') timer = setTimeout(() => follow(id), POLL_MS);
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!bggId || running) return;
		clearTimeout(timer);
		error = '';
		try {
			job = await api().startBggImport(bggId);
		} catch (err) {
			error = (err as Error).message;
			job = undefined;
			return;
		}
		if (job.status === 'running') timer = setTimeout(() => follow(job!.id), POLL_MS);
	}

	const gameHref = (item: NonNullable<BggImport['item']>) => `/games/${item.id ?? item.slug ?? item.bggId}`;
</script>

<svelte:head>
	<title>{t('import.title')} · Meeple Marshal</title>
</svelte:head>

<h1>{t('import.title')}</h1>

{#if !user.ready}
	<p class="muted">{t('import.checking')}</p>
{:else if !isAdmin}
	<p class="card" role="alert">{t('import.adminOnly')}</p>
{:else}
<section class="card stack">
	<p class="intro">{@html t('import.intro')}</p>

	<form class="row" onsubmit={submit}>
		<label class="id">
			{t('import.idLabel')}
			<input
				bind:value={input}
				inputmode="numeric"
				autocomplete="off"
				placeholder={t('import.idPlaceholder')}
				aria-invalid={input.trim() !== '' && !bggId}
				disabled={running}
				required
			/>
		</label>
		<button type="submit" disabled={!bggId || running}>
			{running ? t('import.running') : t('import.submit')}
		</button>
	</form>
	{#if input.trim() && !bggId}
		<p class="muted hint">{t('import.invalidId')}</p>
	{/if}

	{#if job}
		<div class="progress" aria-live="polite">
			<progress
				max={maxStep}
				value={stepIndex}
				class:failed={job.status === 'failed'}
				aria-label={t('import.progress')}
			></progress>
			<ol class="steps">
				{#each BGG_IMPORT_STEPS as step, i (step)}
					<li
						class:current={step === job.step}
						class:past={i < stepIndex || job.status === 'done'}
						class:failed={job.status === 'failed' && step === job.step}
					>
						{t(`import.step.${step}`)}
					</li>
				{/each}
			</ol>
		</div>

		{#if job.status === 'failed'}
			<p class="error" role="alert">{t('import.failed', { error: job.error ?? '' })}</p>
		{:else if job.status === 'done' && job.item}
			<div class="result row">
				{#if job.item.thumbnail}
					<img src={job.item.thumbnail} alt="" width="64" height="64" />
				{/if}
				<p>{t('import.done', { name: job.item.name })}</p>
				<a class="button" href={gameHref(job.item)}>{t('import.open')}</a>
			</div>
		{/if}
	{/if}

	{#if error}
		<p class="error" role="alert">{error}</p>
	{/if}
</section>
{/if}

<style>
	h1 { margin-top: 0; }
	.intro { margin: 0; }
	form { align-items: end; }
	.id { flex: 1 1 16rem; }
	.hint { margin: 0; font-size: 0.85rem; }
	.progress { display: grid; gap: 0.4rem; }
	progress {
		width: 100%;
		height: 0.6rem;
		appearance: none;
		border: none;
		border-radius: 999px;
		overflow: hidden;
		background: var(--border);
		accent-color: var(--accent);
	}
	progress::-webkit-progress-bar { background: var(--border); }
	progress::-webkit-progress-value { background: var(--accent); transition: width 0.3s ease; }
	progress::-moz-progress-bar { background: var(--accent); }
	progress.failed::-webkit-progress-value { background: #a12; }
	progress.failed::-moz-progress-bar { background: #a12; }
	.steps {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: 0.8rem;
		color: var(--muted);
	}
	.steps .past { color: var(--text); }
	.steps .current { color: var(--text); font-weight: 600; }
	.steps .failed { color: var(--danger); }
	.result p { margin: 0; flex: 1; }
	.result img { object-fit: contain; border-radius: 6px; background: var(--bg); }
</style>
