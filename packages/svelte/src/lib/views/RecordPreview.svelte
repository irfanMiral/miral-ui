<script module lang="ts">
	/** A tab id of its own, so the record's unsaved-change marks do not touch a real tab. */
	export const previewTab = (href: string) => `preview:${href}`;
</script>

<script lang="ts">
	import { getWorkbench } from '../kernel/workbench.svelte';
	import ViewHost from '../kernel/ViewHost.svelte';
	import ViewSlot from '../kernel/ViewSlot.svelte';

	interface Props {
		/** The record's own page, like `/products/123`. Its view is shown here in its narrow form. */
		href: string;
		/** The tab of the list it belongs to. */
		owner: string | undefined;
		/** Said when the record's page cannot be loaded. */
		loadError: string;
	}
	const { href, owner, loadError }: Props = $props();

	const workbench = getWorkbench();
	const resolved = $derived(workbench.views.resolve(href));
	const tabId = $derived(previewTab(href));
	const definition = $derived(
		resolved?.definition.quick
			? {
					...resolved.definition,
					type: `${resolved.definition.type}:quick`,
					component: resolved.definition.quick
				}
			: resolved?.definition
	);

	// The list's tab carries the mark, and asks when it is closed with this record not saved.
	$effect(() => {
		const list = owner;
		if (!list || !workbench.tabs.dirty.has(tabId)) return;
		workbench.tabs.dirty.add(list);
		return () => workbench.tabs.dirty.delete(list);
	});
</script>

{#key href}
	{#if resolved && definition}
		<ViewSlot loader={workbench.loader} {definition} {loadError}>
			{#snippet children(View)}
				<ViewHost {tabId} active={true} embedded>
					<View params={resolved.params} query={resolved.query} active={true} {tabId} />
				</ViewHost>
			{/snippet}
		</ViewSlot>
	{/if}
{/key}
