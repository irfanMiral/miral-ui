<script lang="ts">
	import ToolsFold from './ToolsFold.svelte';

	const { width }: { width: string } = $props();
</script>

<div style:width class="flex">
	<ToolsFold>
		<button type="button" style="width: 200px">One</button>
		<button type="button" style="width: 200px">Two</button>
	</ToolsFold>
</div>
