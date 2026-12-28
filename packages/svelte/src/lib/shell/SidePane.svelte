<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import IconButton from '../components/IconButton.svelte';

	interface Props {
		title: string;
		/** The one button at the end of the title row. */
		action: Pick<ComponentProps<typeof IconButton>, 'icon' | 'label' | 'onclick' | 'run'>;
		children: Snippet;
	}
	const { title, action, children }: Props = $props();
</script>

<!-- A pane beside the editor: a title row with one button, and what it holds. -->
<div class="flex h-full flex-col gap-2 pb-3">
	<div class="flex h-(--miral-bar) shrink-0 items-center justify-between ps-4 pe-2">
		<h2 class="truncate text-sm font-semibold">{title}</h2>
		<IconButton {...action} />
	</div>
	{@render children()}
</div>
