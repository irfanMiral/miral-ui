<script lang="ts">
	import {
		LayoutPanelLeftIcon,
		PanelBottomIcon,
		PanelLeftIcon,
		PanelRightIcon,
		RefreshCwIcon
	} from '@lucide/svelte';
	import { untrack, type Snippet } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import IconButton from '../components/IconButton.svelte';
	import type { DockEntry } from '../kernel/dock-state.svelte';
	import { MOBILE_QUERY } from '../kernel/shell-state.svelte';
	import type { Group } from '../kernel/tabs';
	import type { Workbench } from '../kernel/workbench.svelte';
	import { appearance } from '../storage/appearance.svelte';
	import {
		FRAME,
		savedShare,
		windowKeys,
		windowStorage,
		type SavedWindow
	} from '../storage/window';
	import AccountMenu from './AccountMenu.svelte';
	import ActivityBar from './ActivityBar.svelte';
	import AppShell from './AppShell.svelte';
	import CommandPalette from './CommandPalette.svelte';
	import ContextMenu from './ContextMenu.svelte';
	import EditorArea from './EditorArea.svelte';
	import EditorColumn from './EditorColumn.svelte';
	import Explorer from './Explorer.svelte';
	import { createLayoutPrefs, type LayoutPrefs } from './layout-prefs.svelte';
	import { setPageLabels } from '../kernel/page-labels';
	import { chordLabel } from '../kernel/chord-label';
	import { layoutItems } from './layout-items';
	import { linkTarget } from './link-tabs';
	import MenuBar from './MenuBar.svelte';
	import { createPages } from './pages.svelte';
	import { visibleModules } from './visible-modules';
	import { createPalette } from './palette.svelte';
	import Dock from './Dock.svelte';
	import SidePane from './SidePane.svelte';
	import StatusItems from './StatusItems.svelte';
	import TabStrip from './TabStrip.svelte';
	import TitleSearch from './TitleSearch.svelte';
	import Toaster from './Toaster.svelte';
	import type { MenuAction, ShellLabels, ShellModule } from './types';
	import UnsavedDialog from './UnsavedDialog.svelte';

	interface Props {
		/** Saves the layout per app. */
		id: string;
		workbench: Workbench;
		/** Rail entries; each lists its pages in the sidebar. */
		modules: ShellModule[];
		user: { name: string; email: string };
		/** What concerns the person: the account menu. */
		actions: MenuAction[];
		/** What concerns the person's look, such as theme and language: the top of the account menu. */
		settings?: MenuAction[];
		labels: ShellLabels;
		/** The router's current path, so the active module follows it. */
		path: string;
		/** Shown in the status bar. */
		status?: Snippet;
		/** Shown when no registered view matches the address. */
		fallback?: Snippet;
		/** How the person left the window, so the first paint matches. */
		saved: SavedWindow;
		/** State of the live connection for the status bar. The library opens none: the app's store does. */
		live?: () => { state: 'live' | 'connecting' | 'paused'; label: string };
		/** What the right panel of the window holds, like the tickets. Without entries there is no panel
		 *  and no button for it. */
		dock?: DockEntry[];
		/** Which parts of the app this window shows (a `part` key on an entry, field, tab or column). */
		shows?: (part: string) => boolean;
		/** Shown at the start of the title bar and the phone's top bar, such as the app's mark. */
		logo?: Snippet;
	}

	const {
		id,
		workbench,
		modules: all,
		user,
		actions,
		settings = [],
		labels,
		path,
		status,
		fallback,
		saved,
		live,
		dock = [],
		shows,
		logo
	}: Props = $props();

	$effect.pre(() => {
		workbench.shows = shows ?? (() => true);
	});
	const modules = $derived(visibleModules(all, workbench.has));

	const pages = untrack(() =>
		createPages({
			workbench,
			modules: () => modules,
			path: () => path,
			goTo: () => labels.goTo,
			section: workbench.tabs.active ? undefined : saved.section,
			keepSection: (section) => windowStorage.setItem(windowKeys(id).section, section),
			onopened: () => {
				if (phone.current) shell?.toggleSidebar(false);
			}
		})
	);
	setPageLabels({
		get tools() {
			return labels.pageTools;
		},
		get more() {
			return labels.moreModules;
		}
	});
	const layout = untrack(() => createLayoutPrefs(id, saved.bars));
	const densityChoice = $derived(
		[...settings, ...actions].find(
			(action): action is Extract<MenuAction, { choices: unknown }> =>
				action.id === 'density' && 'choices' in action
		)
	);
	const palette = untrack(() =>
		createPalette({
			workbench,
			pages,
			labels: () => labels,
			layout: {
				items: () =>
					layoutItems({
						prefs: layout.prefs,
						labels,
						panelOpen: workbench.panel.open,
						sidebarOpen: shell?.sidebarShown() ?? true,
						density: densityChoice,
						chord: (command) => {
							const text = workbench.keybindings.shortcutOf(command);
							return text
								? chordLabel(text, /Mac|iPhone|iPad/.test(navigator.platform))
								: undefined;
						}
					}),
				run: runLayout
			}
		})
	);

	// The quick panel's "customise layout": each choice is a part of the window or a way to see it.
	function runLayout(value: string) {
		const [, key, arg] = value.split(':');
		if (key === 'reset') layout.reset();
		else if (key === 'density') densityChoice?.choose(arg);
		else if (key === 'side') layout.set('sidebarRight', arg === 'right');
		else if (key === 'align') layout.set('panelAlign', arg as LayoutPrefs['panelAlign']);
		else if (key === 'sidebar') shell?.toggleSidebar();
		else if (key === 'panel') workbench.panel.toggle();
		else if (key === 'fullscreen') void workbench.commands.execute('view.fullScreen');
		else if (key === 'zen') {
			layout.toggle('zen');
			if (layout.prefs.zen) {
				shell?.toggleSidebar(false);
				workbench.panel.hide();
			}
		} else layout.toggle(key as 'menu' | 'rail' | 'status' | 'centered');
	}

	let shell = $state<{ toggleSidebar: (open?: boolean) => void; sidebarShown: () => boolean }>();
	$effect(() => {
		workbench.host.toggleSidebar = (open) => shell?.toggleSidebar(open);
	});

	$effect(() => workbench.dock.set(dock));
	// Something opened in the editor: the wide panel gives the room back.
	$effect(() => {
		void workbench.tabs.active?.id;
		untrack(() => (workbench.dock.wide = false));
	});
	/** What waits in the panel, as its button says. */
	const waiting = $derived(dock.reduce((sum, entry) => sum + (entry.count ?? 0), 0));
	const phone = new MediaQuery(
		MOBILE_QUERY,
		untrack(() => saved.phone)
	);
	// A phone works by touch: the saved desktop density is ignored while the phone layout is on.
	$effect(() => {
		const mobile = phone.current;
		void appearance.density;
		untrack(() => {
			appearance.read();
			if (mobile) document.documentElement.dataset.density = 'touch';
		});
	});

	$effect(() => workbench.preloader.whenIdle());

	// The time between pointing at a link and pressing it is enough to get its page ready.
	let pointed = '';
	function prepareLink(event: Event) {
		const href = (event.target as Element).closest?.('a[href]')?.getAttribute('href') ?? '';
		if (href === pointed) return;
		pointed = href;
		if (href.startsWith('/')) workbench.preload(href);
	}

	function keepOpened(event: MouseEvent) {
		const active = workbench.tabs.active;
		if (active && (event.target as Element).closest('[role="treeitem"]'))
			workbench.tabs.keep(active.id);
	}

	function followLink(event: MouseEvent) {
		const target = linkTarget(event, path);
		if (!target) return;
		event.preventDefault();
		if (target.background) pages.openInBackground(target.href, target.text);
		else if ((event.target as Element).closest('.miral-page'))
			pages.follow(target.href, target.text);
		else pages.open(target.href, target.text);
	}
</script>

<svelte:head>
	<title>
		{workbench.tabs.active ? `${workbench.tabs.active.title} · ${labels.appName}` : labels.appName}
	</title>
</svelte:head>

<svelte:window
	onkeydown={(event: KeyboardEvent) => workbench.handleKey(event)}
	onclick={followLink}
	onauxclick={followLink}
	onpointerover={prepareLink}
	onfocusin={prepareLink}
/>

{#snippet account()}
	<AccountMenu
		name={user.name}
		email={user.email}
		label={labels.account}
		actions={[...settings, ...actions]}
	/>
{/snippet}

{#snippet sidebarToggle()}
	<IconButton
		icon={PanelLeftIcon}
		label={labels.toggleSidebar}
		onclick={() => shell?.toggleSidebar()}
	/>
{/snippet}

{#snippet menubar()}
	{#if logo}
		{@render logo()}
	{:else}
		<div
			class="flex size-6 shrink-0 items-center justify-center rounded bg-primary text-2xs text-primary-foreground"
			aria-hidden="true"
		>
			{labels.appName[0]}
		</div>
	{/if}
	{#if layout.prefs.menu && !layout.prefs.zen}<MenuBar {workbench} label={labels.menubar} />{/if}
{/snippet}

{#snippet titlecenter()}
	<TitleSearch {workbench} {palette} {labels} />
{/snippet}

{#snippet titleend()}
	<IconButton
		icon={LayoutPanelLeftIcon}
		label={labels.layoutTitle}
		onclick={() => workbench.host.palette('layout')}
	/>
	<IconButton
		icon={PanelLeftIcon}
		label={labels.toggleSidebar}
		onclick={() => shell?.toggleSidebar()}
	/>
	<IconButton
		icon={PanelBottomIcon}
		label={labels.togglePanel}
		pressed={workbench.panel.open}
		onclick={() => workbench.panel.toggle()}
	/>
	{#if dock.length > 0}
		<IconButton
			icon={PanelRightIcon}
			label={labels.toggleSide}
			pressed={workbench.dock.open}
			onclick={() => workbench.dock.toggle()}
		/>
		{#if waiting > 0}
			<span class="text-2xs text-muted-foreground tabular-nums" aria-hidden="true">{waiting}</span>
		{/if}
	{/if}
{/snippet}

{#snippet footer()}
	<StatusItems {workbench} {labels} {live} userName={user.name}>{@render status?.()}</StatusItems>
{/snippet}

<AppShell
	bind:this={shell}
	{id}
	labels={{
		sidebar: labels.drawerSidebar,
		side: labels.sideTitle
	}}
	sideOpen={workbench.dock.open}
	sideWide={workbench.dock.wide}
	onsideclose={() => workbench.dock.toggle(false)}
	sidebarSize={savedShare(saved.sidebar, FRAME, 0)}
	phone={saved.phone}
	railOpen={layout.prefs.rail && !layout.prefs.zen}
	statusOpen={layout.prefs.status && !layout.prefs.zen}
	centered={layout.prefs.centered}
	sidebarRight={layout.prefs.sidebarRight}
	{account}
	{menubar}
	{titlecenter}
	{titleend}
	status={footer}
>
	{#snippet side()}<Dock
			{workbench}
			label={labels.sideTitle}
			closeLabel={labels.closePanel}
			maximiseLabel={labels.maximisePanel}
			restoreLabel={labels.restorePanel}
		/>{/snippet}
	{#snippet rail()}
		<ActivityBar {workbench} {modules} {pages} {labels} {account} />
	{/snippet}

	{#snippet sidebar()}
		<SidePane
			title={pages.current?.label ?? labels.appName}
			action={{
				icon: RefreshCwIcon,
				label: labels.refresh,
				run: () => workbench.reload()
			}}
		>
			{#if pages.current?.panel}
				{@render pages.current.panel()}
			{:else}
				<!-- A double press on an entry keeps its tab; the keyboard has "Keep open" in the tab's menu. -->
				<div role="presentation" class="contents" ondblclick={keepOpened}>
					<Explorer
						{id}
						{modules}
						area={pages.current?.id}
						current={workbench.tabs.active?.url ?? path}
						label={labels.nav}
						filter={{ label: labels.filterPages, empty: labels.paletteEmpty }}
						resize={labels.resizePanel}
						collapseAll={labels.collapseAll}
						folds={saved.folds}
						sizes={saved.sizes}
						onopen={(href, text) => pages.open(href, text)}
					/>
				</div>
			{/if}
		</SidePane>
	{/snippet}

	<EditorColumn
		{id}
		{workbench}
		size={savedShare(saved.bottom, 'editors,panel', 1)}
		align={layout.prefs.panelAlign}
		labels={{
			panels: labels.panels,
			closePanel: labels.closePanel,
			resizePanel: labels.resizePanel,
			filterPanel: labels.filterPanel
		}}
	>
		<EditorArea
			{workbench}
			{fallback}
			loadError={labels.viewLoadFailed}
			crashLabels={{ message: labels.viewCrashed, retry: labels.viewRetry }}
			dropLabel={labels.tabs.dropHere}
			resizeLabel={labels.tabs.resizeGroups}
		>
			{#snippet strip(group: Group)}
				<TabStrip
					manager={workbench.tabs}
					labels={labels.tabs}
					go={(url: string) => workbench.host.navigate(url)}
					onnew={() => workbench.host.palette('pages')}
					onempty={() => workbench.leaveIfEmpty()}
					lead={group === 0 ? sidebarToggle : undefined}
					{logo}
					dock={dock.length > 0
						? {
								open: workbench.dock.open,
								count: waiting,
								label: labels.toggleSide,
								toggle: () => workbench.dock.toggle()
							}
						: undefined}
					{group}
				/>
			{/snippet}
		</EditorArea>
	</EditorColumn>
</AppShell>

<UnsavedDialog {workbench} {labels} />
{#if phone.current}
	<CommandPalette bind:open={palette.open} {...palette.props} />
{/if}
<ContextMenu {workbench} label={labels.contextMenu} />
<Toaster closeLabel={labels.close} raised />
