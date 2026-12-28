<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import Tree from '../controls/Tree.svelte';

	// An interface, because a type of another file cannot be written into the package's type file.
	interface Props extends ComponentProps<typeof Tree> {}

	let { expanded = $bindable([]), renaming = $bindable(''), ...rest }: Props = $props();
</script>

<!-- A sidebar that is a tree, like the files of an editor. -->
<div class="flex min-h-0 flex-1 flex-col overflow-y-auto px-2 py-1">
	<Tree {...rest} bind:expanded bind:renaming />
</div>
