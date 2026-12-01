<script lang="ts">
	import GameBrowser from '#lib/components/GameBrowser.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<!-- My library: only the games the user owns -->
<GameBrowser catalog={data.catalog} scope="collection" />
