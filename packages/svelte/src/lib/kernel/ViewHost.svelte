<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { setViewHost } from './view-host';
	import { getWorkbench } from './workbench.svelte';

	interface Props {
		tabId: string;
		active: boolean;
		visible?: boolean;
		embedded?: boolean;
		children: Snippet;
	}
	const { tabId, active, visible = true, embedded = false, children }: Props = $props();

	const workbench = getWorkbench();
	let seen = untrack(() => workbench.revision);
	// Stands still while the page is hidden, so one change on the server does not make every open tab
	// load at the same moment. Shown again, the page catches up.
	const revision = $derived.by(() => {
		if (visible) seen = workbench.revision;
		return seen;
	});

	setViewHost({
		get revision() {
			return revision;
		},
		get tabId() {
			return tabId;
		},
		get active() {
			return active;
		},
		get visible() {
			return visible;
		},
		get embedded() {
			return embedded;
		}
	});
</script>

{@render children()}
