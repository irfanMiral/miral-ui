<script lang="ts">
	import { ArrowDownIcon, ArrowUpIcon, ExternalLinkIcon, XIcon } from '@lucide/svelte';
	import {
		Resizable,
		ResizableHandle,
		ResizablePanel,
		createResizableController
	} from '@ui-sdk/svelte/resizable';
	import type { Snippet } from 'svelte';
	import IconButton from '../components/IconButton.svelte';
	import { getViewHost } from '../kernel/view-host';
	import { getWorkbench } from '../kernel/workbench.svelte';
	import { quickStorage, quickWidth } from '../storage/window';
	import { setTitleReader } from './page-head';
	import type { QuickLabels } from './types';

	interface Props {
		labels: QuickLabels;
		/** Whether a row is pressed. The pane stays mounted and folds to nothing, so a list keeps its place. */
		open: boolean;
		/** The pressed row's name, in the pane's header. Without one, the title of the page shown. */
		name?: string;
		previous: (() => void) | undefined;
		next: (() => void) | undefined;
		onopentab: () => void;
		onclose: () => void;
		/** The list. */
		children: Snippet;
		/** The pressed row. */
		row: Snippet;
	}
	const {
		labels,
		open,
		name: given,
		previous,
		next,
		onopentab,
		onclose,
		children,
		row
	}: Props = $props();

	let shown = $state('');
	setTitleReader((title) => (shown = title));
	const name = $derived(given ?? shown);

	const workbench = getWorkbench();
	const viewHost = getViewHost();
	const controller = createResizableController();

	// The panels register after the first paint.
	$effect(() => {
		const wanted = open;
		const frame = requestAnimationFrame(() => {
			if (wanted !== controller.isCollapsed('quick')) return;
			if (wanted) controller.resize('quick', quickWidth(workbench.app));
			else controller.collapse('quick');
		});
		return () => cancelAnimationFrame(frame);
	});

	function keys(event: KeyboardEvent) {
		if (!open || event.defaultPrevented || (viewHost && !viewHost.active)) return;
		if (event.key === 'Escape') return void onclose();
		const step = event.altKey ? { ArrowDown: next, ArrowUp: previous }[event.key] : undefined;
		if (!step) return;
		event.preventDefault();
		step();
	}
</script>

<svelte:window onkeydown={keys} />

<Resizable
	{controller}
	autoSaveId={`${workbench.app}-quick`}
	storage={quickStorage(workbench.app)}
	class="min-h-0 min-w-0 flex-1 rounded-none border-0 bg-transparent"
>
	<ResizablePanel id="list" minSize="320px" class="p-0">
		<div class="flex h-full min-w-0 flex-col">{@render children()}</div>
	</ResizablePanel>
	<ResizableHandle aria-label={labels.resize} class={open ? '' : 'hidden'} />
	<ResizablePanel
		id="quick"
		defaultSize="0px"
		minSize="320px"
		maxSize="60%"
		collapsible
		collapsedSize="0px"
		class="p-0"
		inert={!open}
	>
		<aside
			data-quick
			aria-label={labels.title}
			class="flex h-full min-h-0 flex-col border-s border-border bg-surface"
		>
			<header class="miral-toolbar flex min-h-(--miral-bar) shrink-0 items-center gap-1 px-2 py-1">
				<!-- A long name takes a second line before it is cut. -->
				<h2
					class="m-0 line-clamp-2 min-w-0 flex-1 ps-2 text-base leading-tight font-semibold break-words"
					title={name}
				>
					{name}
				</h2>
				<IconButton
					icon={ArrowUpIcon}
					label={labels.previous}
					shortcut="Alt+↑"
					disabled={!previous}
					onclick={previous}
				/>
				<IconButton
					icon={ArrowDownIcon}
					label={labels.next}
					shortcut="Alt+↓"
					disabled={!next}
					onclick={next}
				/>
				<IconButton icon={ExternalLinkIcon} label={labels.openInTab} onclick={onopentab} />
				<IconButton icon={XIcon} label={labels.close} shortcut="Esc" onclick={onclose} />
			</header>
			<div class="miral-page min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-4">
				{@render row()}
			</div>
		</aside>
	</ResizablePanel>
</Resizable>
