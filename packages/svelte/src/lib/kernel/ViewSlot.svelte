<script lang="ts">
	import type { Component, Snippet } from 'svelte';
	import type { ViewLoader } from './view-loader';
	import type { ViewDefinition, ViewProps } from './views';

	interface Props {
		loader: ViewLoader;
		definition: ViewDefinition;
		/** Said when the page's code cannot be loaded. */
		loadError: string;
		children: Snippet<[Component<ViewProps>]>;
	}
	const { loader, definition, loadError, children }: Props = $props();

	let loaded = $state.raw<{ definition: ViewDefinition; View: Component<ViewProps> }>();
	let failed = $state.raw<ViewDefinition>();

	// Not `{#await}`: that mounts its content anew whenever its input is looked at again, like on a new
	// tab title, and the page would lose what was typed and load its data twice.
	$effect(() => {
		const wanted = definition;
		if (loaded?.definition === wanted) return;
		let current = true;
		loader.load(wanted).then(
			(module) => {
				if (!current) return;
				loaded = { definition: wanted, View: module.default as unknown as Component<ViewProps> };
				failed = undefined;
			},
			() => current && (failed = wanted)
		);
		return () => (current = false);
	});
</script>

<!-- The code of a page, fetched once. The page stays mounted for as long as it is the same page. -->
{#if loaded && loaded.definition === definition}
	{@render children(loaded.View)}
{:else if failed === definition}
	<p role="alert" class="text-danger">{loadError}</p>
{:else}
	<span class="sr-only" aria-busy="true"></span>
{/if}
