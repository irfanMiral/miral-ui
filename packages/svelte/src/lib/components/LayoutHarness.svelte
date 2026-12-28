<script lang="ts">
	import List from './List.svelte';
	import Message from './Message.svelte';
	import Section from './Section.svelte';
	import Text from './Text.svelte';

	const { problem = '', names = [] }: { problem?: string; names?: string[] } = $props();
</script>

<Section title="People">
	<Message text={problem} />
	<List items={names} itemKey={(name) => name} empty="Nobody yet" label="Names">
		{#snippet children(name)}<Text strong>{name}</Text>{/snippet}
		{#snippet end(name)}{name.length}{/snippet}
	</List>
</Section>
