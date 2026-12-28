<!-- A record page for the tests: it says which record it is and has a field to type in. -->
<script lang="ts">
	import type { ViewProps } from '../kernel/views';
	import TabHeader from './TabHeader.svelte';

	const { params }: ViewProps = $props();
</script>

<TabHeader title={`Thing ${params.id}`} />
<p>Record {params.id}</p>
<input aria-label="Memo" />
