<script lang="ts">
	import type { Snippet } from 'svelte';
	import './layout.css';

	const { children }: { children: Snippet } = $props();
</script>

<svelte:head><title>Miral UI</title></svelte:head>

{@render children()}
