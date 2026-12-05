<script lang="ts" generics="T">
	import { t } from '#lib/i18n/index.svelte.ts';

	/**
	 * Multiple-value select with type-to-filter (ARIA combobox): the chosen values show as removable chips.
	 * An empty choice is `undefined`, so an unset filter stays absent from the criteria.
	 */
	let {
		value = $bindable(),
		label,
		items,
		placeholder
	}: {
		value?: T[];
		label: string;
		items: { value: T; label: string }[];
		placeholder: string;
	} = $props();

	const id = $props.id();
	let input: HTMLInputElement;
	let query = $state('');
	let open = $state(false);
	let active = $state(0);

	const chosen = $derived((value ?? []).map((v) => items.find((i) => i.value === v) ?? { value: v, label: String(v) }));
	const options = $derived(
		items.filter(
			(i) => !value?.includes(i.value) && i.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
		)
	);
	const expanded = $derived(open && options.length > 0);

	function add(v: T) {
		value = [...(value ?? []), v];
		query = '';
		active = 0;
	}
	function remove(v: T) {
		const next = (value ?? []).filter((x) => x !== v);
		value = next.length ? next : undefined;
	}
	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			if (!open) return void (open = true);
			if (!options.length) return;
			const step = e.key === 'ArrowDown' ? 1 : -1;
			active = (active + step + options.length) % options.length;
			document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: 'nearest' });
		} else if (e.key === 'Enter' && expanded) {
			e.preventDefault();
			const o = options[active];
			if (o) add(o.value);
		} else if (e.key === 'Escape' && open) {
			e.preventDefault();
			open = false;
		} else if (e.key === 'Backspace' && !query && value?.length) {
			remove(value[value.length - 1]);
		}
	}
</script>

<div class="field">
<!-- Own label, not a wrapping one: a wrapping label would target the first chip button, not the input -->
<label for="{id}-input">{label}</label>
<!-- A click on the box (outside the chips) focuses the input; the keyboard reaches the input directly -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="multi-select" onclick={() => input.focus()}>
	{#each chosen as c (c.value)}
		<span class="chip" title={c.label}>
			<span class="chip-label">{c.label}</span>
			<button
				type="button"
				aria-label={t('library.removeFilter', { filter: c.label })}
				onclick={(e) => {
					e.stopPropagation();
					remove(c.value);
				}}>×</button
			>
		</span>
	{/each}
	<input
		bind:this={input}
		id="{id}-input"
		type="text"
		role="combobox"
		autocomplete="off"
		aria-autocomplete="list"
		aria-expanded={expanded}
		aria-controls="{id}-list"
		aria-activedescendant={expanded ? `${id}-${active}` : undefined}
		placeholder={chosen.length ? '' : placeholder}
		bind:value={query}
		onfocus={() => {
			active = 0;
			open = true;
		}}
		oninput={() => {
			active = 0;
			open = true;
		}}
		onblur={() => {
			open = false;
			query = '';
		}}
		{onkeydown}
	/>
	{#if expanded}
		<ul id="{id}-list" role="listbox" aria-multiselectable="true">
			{#each options as o, i (o.value)}
				<!-- mousedown keeps the focus in the input, so blur does not close the list before the click;
				     keyboard selection goes through the combobox input (aria-activedescendant) -->
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<li
					id="{id}-{i}"
					role="option"
					aria-selected="false"
					class:active={i === active}
					onmousedown={(e) => e.preventDefault()}
					onclick={(e) => {
						e.stopPropagation();
						add(o.value);
					}}
					onmouseenter={() => (active = i)}
				>
					{o.label}
				</li>
			{/each}
		</ul>
	{/if}
</div>
</div>

<style>
	/* Same text size as the global `label` wrapping the native selects beside it */
	/* align-content: a taller neighbour (more chips) must not stretch this box */
	.field { display: grid; gap: 0.25rem; font-size: 0.9rem; align-content: start; }
	/* Looks like the inputs and selects beside it (app.css), growing in height as chips are added */
	.multi-select {
		position: relative;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem;
		box-sizing: border-box;
		min-height: calc(1.5em + 0.9rem + 2px);
		padding: 0.2rem 2.2rem 0.2rem 0.3rem;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface)
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%236b665e' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")
			no-repeat right 0.75rem center / 12px 8px;
		cursor: text;
	}
	.multi-select:focus-within { outline: 2px solid var(--text); outline-offset: 2px; }
	input {
		flex: 1;
		min-width: 4rem;
		border: 0;
		padding: 0.2rem 0.3rem;
		background: transparent;
	}
	input:focus-visible { outline: none; }
	input::placeholder { color: inherit; }
	input:focus::placeholder { color: var(--muted); }
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 0.15rem;
		/* One line per chip: a long label is cut with an ellipsis (full text in the title) */
		max-width: 100%;
		min-width: 0;
		box-sizing: border-box;
		padding: 0.05rem 0.15rem 0.05rem 0.5rem;
		border-radius: 999px;
		background: var(--bg);
		border: 1px solid var(--border);
		font-size: 0.85rem;
	}
	.chip-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.chip button {
		padding: 0 0.35rem;
		border: 0;
		background: transparent;
		color: var(--muted);
		line-height: 1.2;
		font-size: 1rem;
		cursor: pointer;
	}
	ul {
		position: absolute;
		z-index: 10;
		inset: calc(100% + 2px) 0 auto;
		max-height: 15rem;
		overflow-y: auto;
		margin: 0;
		padding: 0.25rem 0;
		list-style: none;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		box-shadow: 0 4px 12px rgb(0 0 0 / 0.12);
		cursor: default;
	}
	li { padding: 0.35rem 0.6rem; cursor: pointer; }
	li.active { background: var(--accent); color: var(--accent-contrast); }
</style>
