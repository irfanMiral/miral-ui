<script lang="ts">
	import { untrack } from 'svelte';
	import { SvelteMap, SvelteSet } from 'svelte/reactivity';
	import { ChevronsDownUpIcon, SearchIcon } from '@lucide/svelte';
	import IconButton from '../components/IconButton.svelte';
	import Input from '../controls/Input.svelte';
	import Tree from '../controls/Tree.svelte';
	import type { TreeNode } from '../controls/tree-types';
	import SectionStack from './SectionStack.svelte';
	import { windowKeys, windowStorage } from '../storage/window';
	import {
		activeId,
		areaNodes,
		changedFolds,
		withFold,
		findEntries,
		loaders,
		openIds,
		readFolds,
		writeFolds
	} from './explorer-nodes';
	import type { NavChild, ShellModule } from './types';

	interface Props {
		/** The app's id, which names where the folds are kept. */
		id: string;
		modules: ShellModule[];
		/** The area in view. Every area stays mounted and the others are hidden, so changing it only
		 *  flips attributes. */
		area?: string;
		/** The address of the open page, with its query: it says which entry is the current one. */
		current: string;
		label: string;
		/** The filter field's name and the line when it finds nothing. */
		filter: { label: string; empty: string };
		/** Names the border between two open sections. */
		resize: string;
		/** Names the icon that folds everything of a section; without it the section has no icons. */
		collapseAll?: string;
		/** What the person folded or opened before, as the window was saved. */
		folds?: string;
		/** How the open sections shared the height, as the window was saved. */
		sizes?: string;
		/** Opens a page of the filter's result list. */
		onopen: (href: string, label: string) => void;
	}
	const {
		id,
		modules,
		area,
		current,
		label,
		filter,
		resize,
		collapseAll,
		folds: saved,
		sizes,
		onopen
	}: Props = $props();

	let folds = $state.raw(untrack(() => readFolds(saved)));
	// What folders said when they were first opened; a folder is asked once.
	const known = new SvelteMap<string, NavChild[]>();
	const asked = new SvelteSet<string>();
	const trees = $derived(
		modules.map((module) => ({ module, nodes: areaNodes(module, known), loaders: loaders(module) }))
	);
	$effect(() => {
		for (const { nodes, loaders } of trees)
			for (const open of openIds(nodes, folds)) {
				const load = loaders.get(open);
				if (!load || asked.has(open)) continue;
				asked.add(open);
				void load().then(
					(children) => known.set(open, children),
					() => asked.delete(open)
				);
			}
	});
	const active = $derived(activeId(modules, current));

	function fold(nodes: ReturnType<typeof areaNodes>, open: string[]) {
		const next = changedFolds(nodes, folds, open);
		if (next.size === folds.size && [...next].every(([key, value]) => folds.get(key) === value))
			return;
		folds = next;
		windowStorage.setItem(windowKeys(id).folds, writeFolds(next));
	}

	const isHeading = (node: TreeNode) => node.id.startsWith('heading:');
	// The first section holds the pages of every day and is open; each heading is a section of its own.
	const sectionsOf = (module: ShellModule, nodes: TreeNode[]) => {
		const daily = nodes.filter((node) => !isHeading(node));
		const own = `section:${module.id}`;
		return [
			...(daily.length > 0
				? [{ id: own, label: module.label, open: true, bare: true, nodes: daily }]
				: []),
			...nodes.filter(isHeading).map((node) => ({
				id: node.id,
				label: node.label,
				open: folds.get(node.id) ?? false,
				nodes: node.children ?? []
			}))
		];
	};

	// Every area has its own stack but the window has one cookie of sizes, so a stack's pairs are
	// laid over what the others kept.
	let sizeText = untrack(() => sizes ?? '');
	function keepSizes(next: string) {
		const pairs = new SvelteMap(
			sizeText
				.split(',')
				.filter(Boolean)
				.map((pair) => pair.split('=') as [string, string])
		);
		for (const pair of next.split(',').filter(Boolean)) {
			const [key, size] = pair.split('=');
			pairs.set(key, size);
		}
		sizeText = [...pairs].map(([key, size]) => `${key}=${size}`).join(',');
		windowStorage.setItem(windowKeys(id).sizes, sizeText);
	}

	function setFold(key: string, open: boolean) {
		folds = withFold(folds, key, open);
		windowStorage.setItem(windowKeys(id).folds, writeFolds(folds));
	}

	// The section with the open page is unfolded when the page opens; the person may fold it again.
	let seen: string | undefined;
	$effect(() => {
		const now = active;
		if (!now || now === seen) return;
		seen = now;
		const inside = (node: TreeNode): boolean => node.id === now || !!node.children?.some(inside);
		const heading = trees.flatMap(({ nodes }) => nodes.filter(isHeading)).find(inside);
		if (heading && !untrack(() => folds.get(heading.id))) setFold(heading.id, true);
	});

	let search = $state('');
	const found = $derived(findEntries(modules, search));
	const hits = $derived(found.flatMap((group) => group.children ?? []));
	let results = $state<HTMLElement>();

	function keys(event: KeyboardEvent) {
		if (event.key === 'Escape') search = '';
		else if (event.key === 'Enter' && hits[0]?.href) {
			event.preventDefault();
			onopen(hits[0].href, hits[0].label);
		} else if (event.key === 'ArrowDown')
			results?.querySelector<HTMLElement>('[data-tree-row]')?.focus();
		else return;
		event.stopPropagation();
	}
</script>

<nav aria-label={label} class="miral-chrome flex min-h-0 flex-1 flex-col gap-1">
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div class="relative shrink-0 px-2" onkeydown={keys}>
		<SearchIcon
			class="pointer-events-none absolute start-4.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			type="search"
			bind:value={search}
			aria-label={filter.label}
			placeholder={filter.label}
			class="ps-7"
		/>
	</div>
	<div class="min-h-0 flex-1 overflow-y-auto px-2 pb-2" bind:this={results} hidden={!search}>
		{#if search}
			<Tree {label} items={found} expanded={found.map((group) => group.id)} empty={filter.empty} />
		{/if}
	</div>
	<div class="flex min-h-0 flex-1 flex-col" hidden={!!search}>
		{#each trees as { module, nodes } (module.id)}
			{const sections = $derived(sectionsOf(module, nodes))}
			<div class="flex min-h-0 flex-1 flex-col" hidden={area !== undefined && module.id !== area}>
				<SectionStack {sections} onfold={setFold} resizeLabel={resize} {sizes} onsize={keepSizes}>
					{#snippet body(key)}
						{const items = $derived(sections.find((one) => one.id === key)?.nodes ?? [])}
						<Tree
							label={module.label}
							{items}
							{active}
							bind:expanded={() => openIds(items, folds), (open) => fold(items, open)}
						/>
					{/snippet}
					{#snippet tools(key)}
						{#if collapseAll}
							<IconButton
								icon={ChevronsDownUpIcon}
								size="xs"
								label={collapseAll}
								onclick={() => {
									const items = sections.find((one) => one.id === key)?.nodes ?? [];
									fold(items, []);
								}}
							/>
						{/if}
					{/snippet}
				</SectionStack>
			</div>
		{/each}
	</div>
</nav>
