<script lang="ts">
	import PageView from './PageView.svelte';
</script>

<PageView title="Matching">
	{#snippet tools()}<button type="button">This month</button>{/snippet}
	{#snippet actions()}<button type="button">Read list</button>{/snippet}
	<p>Report content</p>
</PageView>
