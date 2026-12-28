<script lang="ts">
	import { ArrowLeftIcon, ArrowRightIcon, SearchIcon } from '@lucide/svelte';
	import IconButton from '../components/IconButton.svelte';
	import type { Workbench } from '../kernel/workbench.svelte';
	import CommandPalette from './CommandPalette.svelte';
	import type { Palette } from './palette.svelte';
	import type { ShellLabels } from './types';

	interface Props {
		workbench: Workbench;
		palette: Palette;
		labels: ShellLabels;
	}
	const { workbench, palette, labels }: Props = $props();
</script>

{#snippet trigger()}
	<button
		type="button"
		class="flex h-6 w-full min-w-0 items-center justify-center gap-2 rounded-md border border-border bg-surface/60 px-3 text-muted-foreground hover:bg-hover hover:text-foreground"
		title={labels.palettePlaceholder}
		onclick={() => workbench.host.palette('start')}
	>
		<SearchIcon class="size-3.5 shrink-0" aria-hidden="true" />
		<span class="truncate">
			{#if palette.scope}
				<span class="font-medium text-foreground">{palette.scope.label}</span>
				{#if palette.scope.value}<span> · {palette.scope.value}</span>{/if}
			{:else}
				{workbench.tabs.active?.title || labels.appName}
			{/if}
		</span>
	</button>
{/snippet}

<!-- The middle of the title bar: back, forward, and the search box that turns into the palette. -->
<div class="flex w-full min-w-0 items-center gap-1">
	<IconButton icon={ArrowLeftIcon} label={labels.back} onclick={() => history.back()} />
	<IconButton icon={ArrowRightIcon} label={labels.forward} onclick={() => history.forward()} />
	<div class="min-w-0 flex-1">
		<CommandPalette bind:open={palette.open} {...palette.props} {trigger} />
	</div>
</div>
