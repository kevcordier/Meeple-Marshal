<script lang="ts">
	import { t } from '#lib/i18n/index.svelte.ts';

	/**
	 * A player's name: picked in the list of known names, or typed after choosing "New player…".
	 * Without known names (or for an automa seat) it is a plain text field.
	 */
	let {
		value = $bindable(),
		known = [],
		taken = [],
		free = false,
		label
	}: {
		value: string;
		/** Names to pick from (the account's players) */
		known?: string[];
		/** Names of the other players: greyed out in the list */
		taken?: string[];
		/** Always a text field (automa seat) */
		free?: boolean;
		label: string;
	} = $props();

	/** "New player…" choice of the list */
	const NEW = '\0new';
	/** A new name is being typed: back to the list (with that name in it) once the field is left */
	let typing = $state(false);
	const options = $derived(known.includes(value) || !value ? known : [value, ...known]);

	function choose(choice: string) {
		if (choice !== NEW) return void (value = choice);
		value = '';
		typing = true;
	}
</script>

{#if known.length && !free && !typing}
	<select {value} onchange={(e) => choose(e.currentTarget.value)} required aria-label={label}>
		{#each options as option (option)}
			<option value={option} disabled={taken.includes(option)}>{option}</option>
		{/each}
		<option value={NEW}>{t('play.newPlayerName')}</option>
	</select>
{:else}
	<input
		bind:value
		required
		aria-label={label}
		onblur={() => (typing = !value.trim())}
		{@attach (el) => void (typing && el.focus())}
	/>
{/if}
