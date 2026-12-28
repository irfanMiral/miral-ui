<script lang="ts">
	import { untrack } from 'svelte';
	import RichText from './RichText.svelte';

	const { start = '' }: { start?: string } = $props();
	let value = $state(untrack(() => start));
</script>

<RichText
	bind:value
	label="Description"
	tools={{
		bold: 'Bold',
		italic: 'Italic',
		heading: 'Heading',
		bullets: 'Bullets',
		numbers: 'Numbers',
		link: 'Link',
		address: 'Address',
		apply: 'Apply',
		unlink: 'Remove link'
	}}
/>
<output data-testid="value">{value}</output>
<button type="button" onclick={() => (value = 'From **outside**')}>Replace</button>
