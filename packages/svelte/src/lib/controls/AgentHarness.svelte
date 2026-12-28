<script lang="ts">
	import Button from './Button.svelte';
	import Field from './Field.svelte';
	import Input from './Input.svelte';
	import Select from './Select.svelte';

	let name = $state('');
	let plan = $state('basic');
</script>

<Field label="Name"><Input bind:value={name} /></Field>
<Field label="Plan">
	<Select
		bind:value={plan}
		items={[
			{ value: 'basic', label: 'Basic' },
			{ value: 'pro', label: 'Pro' }
		]}
	/>
</Field>
<Button variant="primary">Save</Button>
