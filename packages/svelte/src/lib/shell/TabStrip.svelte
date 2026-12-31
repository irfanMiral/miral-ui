<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		ChevronDownIcon,
		CircleIcon,
		PanelRightIcon,
		PinIcon,
		PlusIcon,
		XIcon
	} from '@lucide/svelte';
	import {
		Menu,
		MenuContent,
		MenuContextTrigger,
		MenuItem,
		MenuSeparator,
		MenuTrigger
	} from '@ui-sdk/svelte/menu';
	import { Tabs, TabsList, TabsTab } from '@ui-sdk/svelte/tabs';
	import IconButton from '../components/IconButton.svelte';
	import { getShell } from '../kernel/shell-state.svelte';
	import type { TabManager } from '../kernel/tab-manager.svelte';
	import type { Group } from '../kernel/tabs';
	import TabSwitcher from './TabSwitcher.svelte';
	import type { TabLabels } from './types';

	interface Props {
		manager: TabManager;
		labels: TabLabels;
		/** Moves the router to the tab's page. The strip never navigates by itself. */
		go: (url: string) => void;
		/** Left of the first tab: the sidebar toggle. */
		lead?: Snippet;
		/** The new tab button: usually opens the command palette or the home page. */
		onnew: () => void;
		/** Which editor group this strip belongs to. */
		group?: Group;
		/** Called when closing left no tab open. */
		onempty?: () => void;
		/** The app's mark, shown in the phone's top bar. */
		logo?: Snippet;
		/** The right panel's switch in the phone's top bar, when the window has one. */
		dock?: { open: boolean; count: number; label: string; toggle: () => void };
	}

	const { manager, labels, go, lead, onnew, group = 0, onempty, logo, dock }: Props = $props();
	const shell = getShell();
	const own = $derived(manager.inGroup(group));
	const shown = $derived(manager.shownIn(group));

	function show(id: string) {
		manager.activate(id);
		const tab = manager.active;
		if (tab) go(tab.url);
	}

	/** The page shows when the button goes down, like in an editor, not when it comes up again. */
	function press(event: PointerEvent, id: string) {
		if (event.button !== 0 || event.pointerType !== 'mouse' || event.ctrlKey) return;
		if (!(event.target as Element).closest('[role="tab"]') || shown?.id === id) return;
		show(id);
	}

	/** After a tab moved, the focused tab may have changed: the router follows it. */
	function followFocus() {
		if (manager.active) go(manager.active.url);
	}

	// Dragging a tab: onto a tab puts it before that one, onto empty strip space puts it last.
	let over = $state('');
	let hovered = $state('');
	const dragged = (event: DragEvent) =>
		manager.dragging !== '' && event.dataTransfer?.types.includes('application/x-miral-tab');
	function dragStart(event: DragEvent, id: string) {
		if (!event.dataTransfer) return;
		manager.dragging = id;
		event.dataTransfer.effectAllowed = 'move';
		event.dataTransfer.setData('application/x-miral-tab', id);
		event.dataTransfer.setData('text/plain', '');
	}
	function dragOver(event: DragEvent, id: string) {
		if (!dragged(event)) return;
		event.preventDefault();
		event.stopPropagation();
		over = id;
	}
	function drop(event: DragEvent, before?: string) {
		if (!dragged(event)) return;
		event.preventDefault();
		event.stopPropagation();
		const id = manager.dragging;
		manager.dragging = '';
		over = '';
		manager.moveToGroup(id, group, before);
		followFocus();
	}

	async function close(id: string) {
		const wasActive = manager.active?.id === id;
		await manager.close(id);
		if (wasActive && manager.active) go(manager.active.url);
		else onempty?.();
	}

	function act(id: string, action: string) {
		const index = own.findIndex((tab) => tab.id === id);
		const tab = own[index];
		if (!tab) return;
		if (action === 'split-right' || action === 'split-down') {
			manager.splitOff(id, action === 'split-right' ? 'row' : 'column');
			return followFocus();
		}
		if (action === 'other') {
			manager.moveToGroup(id, group === 0 ? 1 : 0);
			return followFocus();
		}
		if (action === 'join') {
			manager.unsplit();
			return followFocus();
		}
		if (action === 'close') void close(id);
		else if (action === 'others') {
			void manager.closeOthers(id).then(() => show(id));
		} else if (action === 'all') {
			void manager.closeAll(id).then(() => {
				if (manager.active) go(manager.active.url);
				else onempty?.();
			});
		} else if (action === 'right') {
			void manager.closeToRight(id).then(() => manager.active && go(manager.active.url));
		} else if (action === 'keep') manager.keep(id);
		else if (action === 'pin') manager.pin(id, !tab.pinned);
		else if (action === 'left') manager.move(id, index - 1);
		else if (action === 'move-right') manager.move(id, index + 1);
		else if (action === 'reopen') {
			manager.reopen();
			if (manager.active) go(manager.active.url);
		}
	}

	// The active tab stays in view when the strip scrolls.
	let list: HTMLElement | undefined = $state();
	$effect(() => {
		const id = manager.active?.id;
		if (!id) return;
		list
			?.querySelector(`[data-tab-id="${id}"]`)
			?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
	});

	function onwheel(event: WheelEvent) {
		if (!list || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
		list.scrollLeft += event.deltaY;
	}
</script>

{#if shell?.mobile}
	<div class="flex h-14 shrink-0 items-center gap-1 border-b border-border px-2">
		{#if logo}<span class="flex shrink-0 items-center">{@render logo()}</span>{/if}
		{@render lead?.()}
		<p class="min-w-0 flex-1 truncate px-1 text-md">
			{manager.active?.title || labels.untitled}
		</p>
		<button
			type="button"
			class="relative flex h-11 min-w-11 items-center justify-center rounded-md border border-border bg-transparent px-2 text-xs font-normal"
			aria-label={labels.tabs}
			onclick={() => (shell.switcherOpen = true)}
		>
			{manager.tabs.length}
		</button>
		{#if dock}
			<span class="relative flex shrink-0">
				<IconButton
					icon={PanelRightIcon}
					label={dock.label}
					pressed={dock.open}
					onclick={dock.toggle}
				/>
				{#if dock.count > 0}
					<span
						class="pointer-events-none absolute -top-1 -right-1 min-w-4 rounded-full bg-primary px-1 text-center text-2xs font-normal text-primary-foreground"
					>
						{dock.count}
					</span>
				{/if}
			</span>
		{/if}
		<IconButton icon={PlusIcon} label={labels.newTab} onclick={onnew} />
	</div>
	<TabSwitcher {manager} {labels} bind:open={shell.switcherOpen} {go} {onnew} {onempty} />
{:else}
	<div class="relative flex h-(--miral-bar) shrink-0 items-stretch bg-muted">
		{#if lead}<div class="flex h-full items-center px-2 md:hidden">{@render lead()}</div>{/if}
		<Tabs
			value={shown?.id ?? null}
			activation="manual"
			onValueChange={(id) => id && show(id)}
			class="min-w-0 flex-1"
		>
			<div
				bind:this={list}
				role="presentation"
				{onwheel}
				ondragover={(event) => dragOver(event, '')}
				ondragleave={() => (over = '')}
				ondrop={(event) => drop(event)}
				class="h-full [scrollbar-width:none] overflow-x-auto overflow-y-hidden"
			>
				<TabsList aria-label={labels.tabs} class="flex h-full w-max items-stretch border-b-0">
					{#each own as tab (tab.id)}
						{const current = $derived(shown?.id === tab.id)}
						{const dirty = $derived(manager.dirty.has(tab.id))}
						<Menu onAction={(action) => act(tab.id, String(action))}>
							<MenuContextTrigger
								role="none"
								data-tab-id={tab.id}
								draggable="true"
								ondragstart={(event: DragEvent) => dragStart(event, tab.id)}
								ondragend={() => ((manager.dragging = ''), (over = ''))}
								ondragover={(event: DragEvent) => dragOver(event, tab.id)}
								ondrop={(event: DragEvent) => drop(event, tab.id)}
								onpointerdown={(event: PointerEvent) => press(event, tab.id)}
								onpointerenter={() => (hovered = tab.id)}
								onpointerleave={() => hovered === tab.id && (hovered = '')}
								class={[
									'relative flex h-full shrink-0 items-center',
									tab.pinned ? 'w-9 justify-center' : 'w-44 max-w-[14rem] min-w-28',
									current
										? 'text-foreground'
										: 'text-muted-foreground hover:bg-hover hover:text-foreground',
									over === tab.id && manager.dragging !== tab.id
										? 'bg-selected'
										: current
											? 'bg-surface'
											: 'bg-transparent'
								]}
								ondblclick={() => manager.keep(tab.id)}
								onauxclick={(event: MouseEvent) => {
									if (event.button === 1) {
										event.preventDefault();
										void close(tab.id);
									}
								}}
							>
								<TabsTab
									value={tab.id}
									aria-label={tab.pinned || dirty || tab.preview
										? [
												tab.title || labels.untitled,
												tab.preview && labels.preview,
												dirty && labels.unsaved
											]
												.filter(Boolean)
												.join(', ')
										: undefined}
									onkeydown={(event: KeyboardEvent) => {
										if (event.key === 'Delete' && !tab.pinned) void close(tab.id);
									}}
									class="flex h-full min-w-0 flex-1 items-center gap-1.5 border-0 bg-transparent px-3 text-(length:--miral-text) font-normal text-inherit"
								>
									{#if tab.pinned}
										<PinIcon class="size-3.5" aria-hidden="true" />
										{#if dirty}
											<span class="absolute end-1.5 top-1.5 size-1.5 rounded-full bg-current"
											></span>
										{/if}
									{:else}
										<span class={['truncate', tab.preview && 'italic']}>
											{tab.title || labels.untitled}
										</span>
										{@render manager.marks.get(tab.id)?.()}
									{/if}
								</TabsTab>
								{#if !tab.pinned}
									<!-- Hidden means unclickable too, so a click next to it switches the tab. A dot stands
									     here while something is not saved. The keyboard closes with Delete. -->
									<IconButton
										icon={dirty && hovered !== tab.id ? CircleIcon : XIcon}
										aria-hidden="true"
										label={labels.close}
										size="xs"
										tabindex={-1}
										class={[
											'me-1.5',
											dirty && hovered !== tab.id && '[&_svg]:scale-75 [&_svg]:fill-current',
											current || dirty || hovered === tab.id
												? 'visible'
												: 'pointer-events-none invisible'
										]}
										onclick={() => close(tab.id)}
									/>
								{/if}
							</MenuContextTrigger>
							<MenuContent>
								{#if tab.preview}<MenuItem value="keep">{labels.keepOpen}</MenuItem>{/if}
								<MenuItem value="pin">{tab.pinned ? labels.unpin : labels.pin}</MenuItem>
								<MenuItem value="left">{labels.moveLeft}</MenuItem>
								<MenuItem value="move-right">{labels.moveRight}</MenuItem>
								<MenuSeparator />
								<MenuItem value="split-right" disabled={!manager.split && own.length < 2}>
									{labels.splitRight}
								</MenuItem>
								<MenuItem value="split-down" disabled={!manager.split && own.length < 2}>
									{labels.splitDown}
								</MenuItem>
								{#if manager.split}
									<MenuItem value="other">{labels.moveGroup}</MenuItem>
									<MenuItem value="join">{labels.joinGroups}</MenuItem>
								{/if}
								<MenuSeparator />
								<MenuItem value="close">{labels.close}</MenuItem>
								<MenuItem value="others">{labels.closeOthers}</MenuItem>
								<MenuItem value="right">{labels.closeToRight}</MenuItem>
								<MenuItem value="all" disabled={own.every((one) => one.pinned)}>
									{labels.closeAll}
								</MenuItem>
								<MenuSeparator />
								<MenuItem value="reopen" disabled={!manager.canReopen}>{labels.reopen}</MenuItem>
							</MenuContent>
						</Menu>
					{/each}
				</TabsList>
			</div>
		</Tabs>
		<div class="flex h-full items-center gap-0.5 px-1">
			<IconButton icon={PlusIcon} label={labels.newTab} onclick={onnew} />
			<Menu onAction={(id) => show(String(id))}>
				<MenuTrigger class="miral-iconbutton" aria-label={labels.allTabs} title={labels.allTabs}>
					<ChevronDownIcon aria-hidden="true" />
				</MenuTrigger>
				<MenuContent>
					{#each manager.tabs as tab (tab.id)}
						<MenuItem value={tab.id}>{tab.title || labels.untitled}</MenuItem>
					{/each}
				</MenuContent>
			</Menu>
		</div>
	</div>
{/if}
