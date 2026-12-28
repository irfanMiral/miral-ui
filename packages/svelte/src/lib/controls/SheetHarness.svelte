<!-- Test helper: a Drawer and a ConfirmDialog opened by buttons. -->
<script lang="ts">
	import Button from './Button.svelte';
	import ConfirmDialog from './ConfirmDialog.svelte';
	import Drawer from './Drawer.svelte';

	let drawer = $state(false);
	let confirming = $state(false);
	let deleted = $state(0);
</script>

<Button onclick={() => (drawer = true)}>Open drawer</Button>
<Button onclick={() => (confirming = true)}>Delete</Button>
<p>deleted {deleted}</p>

<Drawer bind:open={drawer} title="Filters" description="Narrow the list.">Drawer body</Drawer>
<ConfirmDialog
	bind:open={confirming}
	title="Delete booking?"
	description="This cannot be undone."
	confirmLabel="Delete it"
	danger
	onconfirm={() => deleted++}
/>
