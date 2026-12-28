<script lang="ts">
	import XIcon from '@lucide/svelte/icons/x';
	import type { Component } from 'svelte';
	import IconButton from '../components/IconButton.svelte';
	import type { FileLabels } from './file-types';

	export interface SelectionAction {
		id: string;
		label: string;
		icon: Component<{ class?: string; 'aria-hidden'?: 'true' }>;
		run: () => unknown;
	}

	interface Props {
		count: number;
		actions: SelectionAction[];
		labels: FileLabels;
		onclear: () => void;
	}
	const { count, actions, labels, onclear }: Props = $props();
</script>

<!-- What a right click offers has no touch way, so the selected files bring their actions here. -->
<div role="toolbar" aria-label={labels.actions} class="miral-files-selection">
	<span class="min-w-0 flex-1 truncate font-medium">{labels.selected(count)}</span>
	{#each actions as action (action.id)}
		<IconButton icon={action.icon} label={action.label} onclick={() => void action.run()} />
	{/each}
	<IconButton icon={XIcon} label={labels.clearSelection} onclick={onclear} />
</div>
