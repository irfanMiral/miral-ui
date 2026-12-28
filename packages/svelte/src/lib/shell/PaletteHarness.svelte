<script lang="ts">
	import CommandPalette from './CommandPalette.svelte';

	interface Props {
		onrun: (value: string) => void;
		/** Gives the palette a page search, as a list in front would. */
		onsearch?: (value: string) => void;
	}
	const { onrun, onsearch }: Props = $props();
	let open = $state(true);
</script>

<CommandPalette
	bind:open
	{onrun}
	title="Command palette"
	placeholder="Type a command"
	empty="No match"
	scope={onsearch ? { label: 'Products', value: '', set: onsearch } : undefined}
	scopeLabels={{
		placeholder: (where) => `Search in ${where}`,
		hint: 'Enter to close',
		clear: 'Clear'
	}}
	items={[
		{ value: 'orders', label: 'Open orders', group: 'Go to', keywords: ['sales'] },
		{ value: 'products', label: 'Open products', group: 'Go to' },
		{ value: 'theme', label: 'Toggle dark mode', group: 'View', hint: 'Ctrl+K T' }
	]}
/>
<p>{open ? 'palette open' : 'palette closed'}</p>
