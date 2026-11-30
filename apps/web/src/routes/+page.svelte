<script lang="ts">
	import { api, coverUrl } from '#lib/api.ts';
	import GameFeatures from '#lib/components/GameFeatures.svelte';
	import { i18n, t } from '#lib/i18n/index.svelte.ts';
	import { user } from '#lib/user.svelte.ts';
	import type { Library } from '@ubc/shared';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let username = $state(user.name);
	let library = $state<Library>();
	let loading = $state(false);
	let error = $state('');

	async function run(task: () => Promise<Library>) {
		loading = true;
		error = '';
		try {
			library = await task();
		} catch (e) {
			error = (e as Error).message;
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		if (user.name) run(() => api().library(user.name));
	});

	function save(e: SubmitEvent) {
		e.preventDefault();
		user.set(username);
	}

	const owned = (slug: string) => !!library?.items.some((i) => i.slug === slug);
	const ownedExp = (slug: string) => library?.ownedExpansions[slug] ?? [];

	function toggleGame(slug: string) {
		run(() => api().setOwned(user.name, slug, !owned(slug)));
	}

	function toggleExpansion(slug: string, id: string) {
		const current = new Set(ownedExp(slug));
		current.has(id) ? current.delete(id) : current.add(id);
		run(() => api().setOwned(user.name, slug, true, [...current]));
	}

	const otherItems = $derived(library?.items.filter((i) => i.kind === 'game' && !i.slug) ?? []);
</script>

<h1>{t('library.title')}</h1>

<form class="row card" onsubmit={save}>
	<label>
		{t('library.username')}
		<input bind:value={username} placeholder={t('library.usernamePlaceholder')} required />
	</label>
	<button type="submit">{t('library.use')}</button>
	{#if user.name}
		<button type="button" class="ghost" disabled={loading} onclick={() => run(() => api().syncBgg(user.name))}>
			{loading ? t('library.syncing') : t('library.sync')}
		</button>
	{/if}
	{#if library?.syncedAt}
		<span class="muted">{t('library.lastSync', { date: new Date(library.syncedAt).toLocaleString(i18n.locale) })}</span>
	{/if}
</form>
{#if error}<p class="error">{error}</p>{/if}

<h2>{t('library.supported')}</h2>
<div class="grid">
	{#each data.catalog as game (game.slug)}
		<article class="card stack">
			{#if game.hasCover}
				<img class="cover" src={coverUrl(game.slug)} alt={game.name} loading="lazy" width="220" height="165" />
			{/if}
			<div>
				<a href="/games/{game.slug}"><strong>{game.name}</strong></a>
				<div class="muted">
					{t('common.playersRange', { ...game.players })} · {t('common.durationRange', { ...game.duration })}
				</div>
			</div>
			<GameFeatures features={game.features} />
			{#if user.name}
				<label class="row">
					<input type="checkbox" checked={owned(game.slug)} disabled={loading} onchange={() => toggleGame(game.slug)} />
					{t('library.owned')}
				</label>
				{#if owned(game.slug) && game.expansions.length}
					<fieldset class="stack">
						<legend class="muted">{t('library.expansions')}</legend>
						{#each game.expansions as exp (exp.id)}
							<label class="row">
								<input
									type="checkbox"
									checked={ownedExp(game.slug).includes(exp.id)}
									disabled={loading}
									onchange={() => toggleExpansion(game.slug, exp.id)}
								/>
								{exp.name}
							</label>
						{/each}
					</fieldset>
				{/if}
			{/if}
		</article>
	{/each}
</div>

{#if otherItems.length}
	<h2>{t('library.others')}</h2>
	<p class="muted">{t('library.othersHint')}</p>
	<div class="grid">
		{#each otherItems as item (item.bggId)}
			<div class="card row">
				{#if item.thumbnail}<img src={item.thumbnail} alt="" width="48" height="48" />{/if}
				<div>
					<strong>{item.name}</strong>
					<div class="muted">
						{#if item.minPlayers}{t('common.playersShort', { min: item.minPlayers, max: item.maxPlayers ?? item.minPlayers })}{/if}
						{#if item.playingTime} · {t('common.duration', { n: item.playingTime })}{/if}
					</div>
				</div>
			</div>
		{/each}
	</div>
{/if}

<style>
	fieldset { border: none; padding: 0; margin: 0; }
	img { object-fit: cover; border-radius: 6px; }
	img.cover {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 3;
		object-fit: contain;
		background: var(--bg);
	}
</style>
