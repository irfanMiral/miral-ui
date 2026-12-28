<script lang="ts">
	import { PageView, Section, Text, type ViewProps } from '../lib';
	import { folders } from './folders.svelte';

	const { params }: ViewProps = $props();
	const item = $derived(folders.find(params.id ?? ''));
</script>

<PageView title={params.id ? (item?.label ?? 'Not there any more') : 'Documents'}>
	<Section title="The tree in the sidebar">
		<Text block>
			Drag an item between others, or onto a folder. A closed folder opens by itself.
		</Text>
		<Text block>
			Alt and up or down moves an item. Alt, Shift and right or left moves it in or out.
		</Text>
		<Text block>F2 renames. A right click shows everything an item can do.</Text>
	</Section>
</PageView>
