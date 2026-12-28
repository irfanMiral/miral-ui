<!--
	@component
	What the editor shows with every tab closed: the few commands that lead back to work, with
	their keys, so an empty window is a place to start from and people learn the shortcuts.
-->
<script lang="ts">
	import { Button } from '@ui-sdk/svelte/button';
	import { chordLabel } from '../kernel/chord-label';
	import type { Workbench } from '../kernel/workbench.svelte';

	interface Props {
		workbench: Workbench;
		/** Ids of the commands, in order. Those that do not apply now are left out. */
		commands?: string[];
	}

	const { workbench, commands = ['tabs.new', 'tabs.reopen', 'view.commands'] }: Props = $props();

	// Context keys are not reactive state, so ask again whenever one changes.
	let version = $state(0);
	$effect(() => workbench.context.subscribe(() => version++));

	const mac = /Mac|iPhone|iPad/.test(navigator.platform);
	const shown = $derived.by(() => {
		void version;
		return commands
			.filter((id) => workbench.commands.enabled(id))
			.map((id) => workbench.commands.get(id)!);
	});
</script>

<div class="grid w-max max-w-full gap-1">
	{#each shown as command (command.id)}
		<Button
			data-variant="ghost"
			class="justify-between gap-8 text-muted-foreground"
			onclick={() => void workbench.commands.execute(command.id)}
		>
			{command.title}
			{#if command.keybinding}<kbd>{chordLabel(command.keybinding, mac)}</kbd>{/if}
		</Button>
	{/each}
</div>
