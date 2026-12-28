<!-- Test helper: a Dialog driven by a button, as an app would use it. -->
<script lang="ts">
	import Button from './Button.svelte';
	import Dialog from './Dialog.svelte';

	let open = $state(false);
	let closed = $state(0);
</script>

<Button onclick={() => (open = true)}>Open</Button>
<p>closed {closed} times</p>
<Dialog bind:open title="Confirm" onclose={() => closed++}>
	Are you sure?
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (open = false)}>Cancel</Button>
	{/snippet}
</Dialog>
