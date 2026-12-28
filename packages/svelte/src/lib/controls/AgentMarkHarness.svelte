<script lang="ts">
	import { Button } from '@ui-sdk/svelte/button';
	const { onclick }: { onclick: () => void } = $props();
</script>

<div data-agent-confirm="Closes the account for good.">
	<Button aria-label="Close account" {onclick}>Close account</Button>
</div>
<Button aria-label="Refresh" {onclick}>Refresh</Button>
