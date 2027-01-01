<script lang="ts">
	import PictureGrid, { type Picture } from './PictureGrid.svelte';

	interface Props {
		initial: Picture[];
		label?: string;
		lead?: boolean;
		reorderable?: boolean;
		withActions?: boolean;
		onpick?: (id: string) => void;
		onreorder?: (ids: string[]) => void;
		chosen?: string;
	}

	const {
		initial,
		label = 'Gallery',
		lead = false,
		reorderable = false,
		withActions = false,
		onpick,
		onreorder,
		chosen
	}: Props = $props();

	let items = $derived(initial);

	function handleReorder(ids: string[]) {
		const byId = new Map(items.map((item) => [item.id, item]));
		items = ids.flatMap((id) => {
			const item = byId.get(id);
			return item ? [item] : [];
		});
		onreorder?.(ids);
	}
</script>

{#snippet actionBar(item: Picture)}
	<button type="button">Edit {item.alt}</button>
{/snippet}

<div class="p-4">
	<PictureGrid
		{items}
		{label}
		{lead}
		{onpick}
		{chosen}
		onreorder={reorderable ? handleReorder : undefined}
		actions={withActions ? actionBar : undefined}
	/>
</div>
