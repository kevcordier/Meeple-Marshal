<script lang="ts">
	import GameBrowser from '#lib/components/GameBrowser.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<!-- Game search: the full list (every supported game, the games of the collection and the other games known from BGG) -->
<GameBrowser catalog={data.catalog} bggGames={data.bggGames} scope="all" />
