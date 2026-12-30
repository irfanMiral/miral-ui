<script lang="ts">
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import {
		Tree,
		TreeItem,
		TreeItemIndicator,
		TreeItemLabel,
		createTreeController,
		visibleTreeRows,
		type TreeItemData
	} from '@ui-sdk/svelte/tree';
	import { tick, untrack } from 'svelte';
	import IconButton from '../components/IconButton.svelte';
	import { RowTools } from './row-tools.svelte';
	import {
		applyMove,
		isPossible,
		moveTo,
		placesOf,
		step,
		type Direction,
		type TreeMove
	} from '../utils/tree-moves';
	import ActionMenu from './ActionMenu.svelte';
	import DragGhost from './DragGhost.svelte';
	import { ItemDrag } from './item-drag.svelte';
	import type { TreeAction, TreeNode } from './tree-types';
	import TreeRename from './TreeRename.svelte';

	interface Props {
		/** Names the tree for screen readers. */
		label: string;
		items: TreeNode[];
		/** Ids of the open branches. */
		expanded?: string[];
		/** The item that is shown elsewhere, like the open page. Its branches open by themselves. */
		active?: string;
		/** An item was pressed. Items with an `href` are links and need nothing here. */
		onopen?: (id: string) => void;
		/** Lets people move items: by dragging, or with Alt and the arrow keys. The tree shows the move at
		 *  once and takes it back when this throws. */
		onmove?: (move: TreeMove) => unknown;
		/** Says no to a move, like one that gets too deep. */
		canMove?: (move: TreeMove) => boolean;
		/** Lets people rename an item with F2. */
		onrename?: (id: string, name: string) => unknown;
		/** The item whose name is being edited. Set it to start, like from an action. */
		renaming?: string;
		actions?: (item: TreeNode) => TreeAction[];
		empty?: string;
	}

	let {
		label,
		items,
		expanded = $bindable([]),
		active,
		onopen,
		onmove,
		canMove = () => true,
		onrename,
		renaming = $bindable(''),
		actions,
		empty
	}: Props = $props();

	// A move that the app has not answered with new items yet.
	let moved = $state.raw<TreeNode[]>();
	$effect(() => {
		void items;
		moved = undefined;
	});
	const shown = $derived(moved ?? items);
	const places = $derived(placesOf(shown));

	const toData = (nodes: TreeNode[]): TreeItemData[] =>
		nodes.map(({ id, label: name, href, children }) => ({
			value: id,
			label: name,
			href,
			children: children && toData(children)
		}));
	const data = $derived(toData(shown));
	const rows = $derived(visibleTreeRows(data, expanded));
	// Pressing a branch that is a page opens the page; its arrow opens the branch.
	const pressOpens = $derived(![...places.values()].some(({ item }) => item.children && item.href));

	const controller = createTreeController();
	let box = $state<HTMLElement>();

	// Only when another item becomes the active one, so its branch can still be closed by hand.
	const activeKnown = $derived(active !== undefined && places.has(active) ? active : undefined);
	$effect(() => {
		const id = activeKnown;
		if (id === undefined) return;
		untrack(() => {
			const closed: string[] = [];
			for (let at = places.get(id)?.parent; at; at = places.get(at)?.parent)
				if (!expanded.includes(at)) closed.push(at);
			if (closed.length > 0) expanded = [...expanded, ...closed];
		});
		void tick().then(() =>
			box
				?.querySelector(`[data-tree-row="${CSS.escape(id)}"]`)
				?.scrollIntoView({ block: 'nearest' })
		);
	});

	async function move(change: TreeMove) {
		const now = applyMove(shown, change);
		moved = now;
		if (change.parent !== null && !expanded.includes(change.parent))
			expanded = [...expanded, change.parent];
		await tick();
		controller.focus(change.id);
		try {
			await onmove?.(change);
		} catch {
			if (moved === now) moved = undefined;
		}
	}
	const allowed = (change: TreeMove | undefined) =>
		change && isPossible(places, change) && canMove(change) ? change : undefined;

	const drag = new ItemDrag<TreeMove>({
		items: '[data-tree-row]',
		idOf: (row) => row.dataset.treeRow ?? '',
		enabled: () => !!onmove && !renaming,
		holds: (id) => !!places.get(id)?.item.children,
		target: (id, { id: over, side, level }) =>
			allowed(moveTo(places, id, over, side, { open: expanded.includes(over), level })),
		open: (id) => {
			if (!expanded.includes(id)) expanded = [...expanded, id];
		},
		drop: (change) => void move(change)
	});
	$effect(() => drag.stop);
	// The mark is as far in as the item will be.
	const dropLevel = $derived(places.get(drag.target?.parent ?? '')?.level ?? 0);

	const rowOf = (target: Element) => target.closest<HTMLElement>('[data-tree-row]');
	const tools = new RowTools((target) => {
		const id = rowOf(target)?.dataset.treeRow;
		return rows.findIndex((row) => row.item.value === id);
	});

	const STEPS = { ArrowUp: 'up', ArrowDown: 'down', ArrowRight: 'in', ArrowLeft: 'out' } as const;
	/** Before the tree sees them: Alt and an arrow also opens and closes branches there. */
	function keys(event: KeyboardEvent) {
		const id = rowOf(event.target as Element)?.dataset.treeRow;
		if (!id || renaming) return;
		if (event.key === 'F2' && onrename) {
			event.preventDefault();
			renaming = id;
		}
		if (!onmove || !event.altKey || !(event.key in STEPS)) return;
		let direction: Direction = STEPS[event.key as keyof typeof STEPS];
		// Left and right alone belong to the tree, so in and out also need Shift.
		const sideways = direction === 'in' || direction === 'out';
		if (sideways !== event.shiftKey) return;
		if (sideways && box && getComputedStyle(box).direction === 'rtl')
			direction = direction === 'in' ? 'out' : 'in';
		event.preventDefault();
		event.stopPropagation();
		const change = allowed(step(places, id, direction));
		if (change) void move(change);
	}

	let menu = $state<ActionMenu>();
	function openMenu(event: MouseEvent, id: string) {
		const item = places.get(id)?.item;
		if (item && actions) menu?.open(event, actions(item));
	}

	async function rename(id: string, name?: string) {
		renaming = '';
		await tick();
		controller.focus(id);
		const text = name?.trim();
		if (text && text !== places.get(id)?.item.label) await onrename?.(id, text);
	}
</script>

<!-- The rows are flat, not nested: one list to measure while something is dragged over it. -->
<div
	class="miral-tree"
	role="presentation"
	bind:this={box}
	data-dragging={drag.id ? true : undefined}
	onkeydowncapture={keys}
	{...tools.events}
>
	<Tree
		aria-label={label}
		items={data}
		mode="none"
		bind:expanded
		current={active}
		expandOnPress={pressOpens}
		onAction={(id: string) => onopen?.(id)}
		{controller}
	>
		{#each rows as { item: { value: id }, level }, index (id)}
			{const node = $derived(places.get(id)?.item)}
			{const showTools = $derived(!!actions && !drag.id && renaming !== id && tools.shows(index))}
			{#if node}
				{#snippet link({ props, children }: { props: object; children?: import('svelte').Snippet })}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the app's own address -->
					<a {...props} href={node.href} draggable="false">{@render children?.()}</a>
				{/snippet}
				<TreeItem
					value={id}
					label={node.label}
					branch={!!node.children}
					class="miral-tree-item"
					data-tree-row={id}
					title={node.title}
					data-dragged={drag.id === id || undefined}
					data-drop={drag.over?.id === id ? drag.over.side : undefined}
					style="--drop-level: {dropLevel}"
					onpointerdown={(event: PointerEvent) => drag.press(event, id, box)}
					oncontextmenu={(event: MouseEvent) => openMenu(event, id)}
				>
					<TreeItemLabel
						class="miral-tree-label"
						render={node.href && renaming !== id ? (link as never) : undefined}
					>
						{#each { length: level - 1 }, depth (depth)}
							<span class="miral-tree-guide" data-guide aria-hidden="true"></span>
						{/each}
						{#if node.children}
							<TreeItemIndicator class="miral-tree-arrow">
								<ChevronDownIcon class="size-4" aria-hidden="true" />
							</TreeItemIndicator>
						{:else}
							<span class="miral-tree-gap" aria-hidden="true"></span>
						{/if}
						{#if node.icon}<node.icon class="size-4 shrink-0" aria-hidden="true" />{/if}
						{#if renaming === id}
							<TreeRename name={node.label} ondone={(name) => void rename(id, name)} />
						{:else}
							<span class="miral-tree-name" data-strong={node.strong || undefined}>
								{node.label}
							</span>
							{#if node.badge !== undefined && !showTools}
								<span class="miral-tree-badge">{node.badge}</span>
							{/if}
						{/if}
					</TreeItemLabel>
					{#if actions && showTools}
						<!-- For the pointer. The keyboard has the same actions in the row's menu. -->
						<span
							class="miral-tree-tools"
							role="presentation"
							onpointerdown={(event) => event.stopPropagation()}
							onclick={(event) => event.stopPropagation()}
							onkeydown={(event) => event.stopPropagation()}
						>
							{#each actions(node).filter((one) => one.icon && !one.menuOnly) as action (action.id)}
								<IconButton
									size="xs"
									tabindex={-1}
									icon={action.icon!}
									label={action.label}
									onclick={() => void action.run()}
								/>
							{/each}
						</span>
					{/if}
				</TreeItem>
			{/if}
		{/each}
	</Tree>
	{#if rows.length === 0 && empty}<p class="miral-tree-empty">{empty}</p>{/if}
	{#if drag.id}
		<DragGhost at={drag.pointer} refused={!drag.target}>
			{places.get(drag.id)?.item.label}
		</DragGhost>
	{/if}
</div>

{#if actions}<ActionMenu bind:this={menu} {label} />{/if}
