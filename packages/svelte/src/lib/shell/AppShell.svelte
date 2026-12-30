<script lang="ts">
	import { tick, untrack, type Snippet } from 'svelte';
	import { Drawer, DrawerBackdrop, DrawerContent, DrawerTitle } from '@ui-sdk/svelte/drawer';
	import {
		Resizable,
		ResizableHandle,
		ResizablePanel,
		createResizableController
	} from '@ui-sdk/svelte/resizable';
	import { ShellState, setShell } from '../kernel/shell-state.svelte';
	import { frameStorage, sideWidth } from '../storage/window';

	interface Props {
		/** Saves the layout per app, so each app remembers its own. */
		id: string;
		/** Names for the two drawers a phone shows: the sidebar and the right panel. */
		labels: { sidebar: string; side: string };
		/** The modules of the app. A column on desktop, the bottom bar on a phone. */
		rail?: Snippet;
		/** The application menu bar along the top, on desktop. */
		menubar?: Snippet;
		/** Middle of the title bar: the command center. */
		titlecenter?: Snippet;
		/** Right end of the title bar: layout toggles. */
		titleend?: Snippet;
		/** The status bar along the bottom, on desktop. */
		status?: Snippet;
		/** The sidebar of the active module: its views, lists and trees. */
		sidebar: Snippet;
		/** Theme, language and sign out. In the rail on desktop, at the foot of the drawer on a phone. */
		account?: Snippet;
		/** The right panel: details of what is in front. On a phone it covers the page. */
		side?: Snippet;
		sideOpen?: boolean;
		/** The right panel takes the width the page can spare. */
		sideWide?: boolean;
		/** Visibility switches from the layout picker. */
		railOpen?: boolean;
		statusOpen?: boolean;
		/** The pages keep a reading width in the middle of the window. */
		centered?: boolean;
		/** The sidebar and the rail stand at the right edge, and the right panel moves to the left. */
		sidebarRight?: boolean;
		/** The person folded the right panel away. It opens again when `sideOpen` stays true. */
		onsideclose?: () => unknown;
		/** The sidebar's saved share of the width, in percent, read from the cookie on the server. */
		sidebarSize?: number;
		/** The server draws the phone layout. */
		phone?: boolean;
		class?: string;
		children: Snippet;
	}

	const {
		id,
		labels,
		rail,
		menubar,
		titlecenter,
		titleend,
		status,
		sidebar,
		account,
		side,
		sideOpen = false,
		sideWide = false,
		railOpen = true,
		statusOpen = true,
		centered = false,
		sidebarRight = false,
		onsideclose,
		sidebarSize,
		phone = false,
		class: className,
		children
	}: Props = $props();

	const shell = new ShellState(untrack(() => phone));
	setShell(shell);
	const controller = createResizableController();
	const columns = untrack(() => frameStorage(id));

	/** Folds the sidebar on desktop (the rail stays) or its drawer on a phone, or opens it again. */
	export function toggleSidebar(open?: boolean) {
		if (shell.mobile) shell.sidebarOpen = open ?? !shell.sidebarOpen;
		else if (open ?? controller.isCollapsed('sidebar')) controller.expand('sidebar');
		else controller.collapse('sidebar');
	}

	export const sidebarShown = () =>
		shell.mobile ? shell.sidebarOpen : !controller.isCollapsed('sidebar');

	// It stays mounted and folds to nothing, so a tab that comes back finds what was typed in it.
	const showSide = () => controller.resize('side', sideWide ? '100%' : sideWidth(id));
	$effect(() => {
		const wanted = sideOpen;
		if (!side || shell.mobile) return;
		// The panels register after the first paint.
		const frame = requestAnimationFrame(() => {
			if (wanted !== controller.isCollapsed('side')) return;
			if (wanted) showSide();
			else controller.collapse('side');
		});
		return () => cancelAnimationFrame(frame);
	});
	// Wide: the page beside it folds away but stays mounted, so it comes back as it was.
	$effect(() => {
		const wide = sideWide;
		if (!side || shell.mobile || !untrack(() => sideOpen)) return;
		if (wide) {
			controller.collapse('main');
			controller.resize('side', '100%');
		} else {
			controller.expand('main');
			controller.resize(
				'side',
				untrack(() => sideWidth(id))
			);
		}
	});
	/** Dragged shut: the page is asked, and what it keeps open comes back. */
	async function folded() {
		if (!side || !sideOpen || !controller.isCollapsed('side')) return;
		await onsideclose?.();
		await tick();
		if (sideOpen) showSide();
	}
</script>

{#snippet sidebarPanel()}
	<ResizablePanel
		id="sidebar"
		defaultSize={sidebarSize ?? '232px'}
		minSize="190px"
		maxSize="340px"
		collapsible
		collapsedSize="0px"
		class="p-0"
	>
		<div class="h-full overflow-hidden bg-sidebar">
			{@render sidebar()}
		</div>
	</ResizablePanel>
{/snippet}
{#snippet mainPanel()}
	<ResizablePanel
		id="main"
		defaultSize={sidebarSize === undefined ? undefined : 100 - sidebarSize}
		minSize="360px"
		collapsible
		collapsedSize="0px"
		class="p-0"
	>
		<div class="miral-main flex h-full flex-col" data-centered={centered || undefined}>
			{@render children()}
		</div>
	</ResizablePanel>
{/snippet}
{#snippet sidePanel()}
	<ResizablePanel
		id="side"
		defaultSize="0px"
		minSize="320px"
		maxSize={sideWide ? '100%' : '60%'}
		collapsible
		collapsedSize="0px"
		class="p-0"
		inert={!sideOpen}
	>
		{@render side?.()}
	</ResizablePanel>
{/snippet}

{#if shell.mobile}
	<div class={['miral-app flex flex-col bg-sidebar text-foreground', className]}>
		<div class="flex min-h-0 flex-1 flex-col bg-surface">{@render children()}</div>
		{#if rail}
			<div class="shrink-0 border-t border-border pb-[env(safe-area-inset-bottom)]">
				{@render rail()}
			</div>
		{/if}
	</div>

	<Drawer bind:open={shell.sidebarOpen} side="left">
		<DrawerBackdrop class="bg-foreground/40" />
		<DrawerContent class="flex w-[88vw] max-w-sm flex-col bg-sidebar p-0">
			<DrawerTitle class="sr-only">{labels.sidebar}</DrawerTitle>
			<div class="min-h-0 flex-1 overflow-y-auto">{@render sidebar()}</div>
			{#if account}
				<div class="flex shrink-0 items-center gap-1 border-t border-border p-2">
					{@render account()}
				</div>
			{/if}
		</DrawerContent>
	</Drawer>

	{#if side}
		<Drawer open={sideOpen} onOpenChange={(open) => !open && onsideclose?.()} side="right">
			<DrawerBackdrop class="bg-foreground/40" />
			<DrawerContent class="flex w-full max-w-none flex-col bg-surface p-0">
				<DrawerTitle class="sr-only">{labels.side}</DrawerTitle>
				{@render side()}
			</DrawerContent>
		</Drawer>
	{/if}
{:else}
	<div class={['miral-app flex flex-col bg-background text-foreground', className]}>
		{#if menubar}
			<!-- The title bar: menus on the left, the command center in the middle, layout
			     toggles on the right, like VS Code. -->
			<div
				class="miral-titlebar grid h-[calc(var(--miral-space)*10)] shrink-0 grid-cols-[minmax(max-content,1fr)_minmax(0,36rem)_minmax(max-content,1fr)] items-center gap-2 px-3"
			>
				<div class="flex items-center gap-1">{@render menubar()}</div>
				<div class="flex min-w-0 justify-center">{@render titlecenter?.()}</div>
				<div class="flex items-center justify-end gap-0.5">{@render titleend?.()}</div>
			</div>
		{/if}
		<div
			class="flex min-h-0 flex-1"
			style:flex-direction={sidebarRight ? 'row-reverse' : undefined}
		>
			{#if rail && railOpen}
				<div class="w-14 shrink-0 overflow-hidden">
					{@render rail()}
				</div>
			{/if}
			<Resizable
				{controller}
				autoSaveId={id}
				storage={columns}
				onLayoutCommit={folded}
				class="min-w-0 flex-1 rounded-none border-0 bg-transparent"
			>
				<!-- The two sides swap in the markup, not with CSS, because the handles measure their
				     neighbours in the order they stand in. -->
				{#if sidebarRight}
					{#if side}
						{@render sidePanel()}
						<ResizableHandle aria-label={labels.side} class={sideOpen ? '' : 'hidden'} />
					{/if}
					{@render mainPanel()}
					<ResizableHandle aria-label={labels.sidebar} />
					{@render sidebarPanel()}
				{:else}
					{@render sidebarPanel()}
					<ResizableHandle aria-label={labels.sidebar} />
					{@render mainPanel()}
					{#if side}
						<ResizableHandle aria-label={labels.side} class={sideOpen ? '' : 'hidden'} />
						{@render sidePanel()}
					{/if}
				{/if}
			</Resizable>
		</div>
		{#if status && statusOpen}{@render status()}{/if}
	</div>
{/if}
