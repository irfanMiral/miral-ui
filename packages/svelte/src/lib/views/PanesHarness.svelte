<script lang="ts">
	import HeadTools from './HeadTools.svelte';
	import Panes from './Panes.svelte';
</script>

<Panes
	panes={[
		{ id: 'first', label: 'First' },
		{ id: 'second', label: 'Second' }
	]}
>
	{#snippet panel(id)}
		<input aria-label={id} required={id === 'second'} />
	{/snippet}
</Panes>
<HeadTools><button type="button">Tool</button></HeadTools>
