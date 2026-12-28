<script lang="ts">
	import LockDialog from './LockDialog.svelte';
	import PasswordInput from './PasswordInput.svelte';

	let open = $state(true);
	let value = $state('');
</script>

<LockDialog {open} title="Sign in again">
	<PasswordInput bind:value revealLabel="Show password" aria-label="Password" />
	<button onclick={() => (open = false)}>Go on</button>
</LockDialog>
<p>typed {value}</p>
