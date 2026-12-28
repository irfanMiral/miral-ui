<script lang="ts" generics="T extends { id: string }">
	import { untrack, type Snippet } from 'svelte';
	import { runBulk } from './run-bulk';
	import type { LookupOption } from '../controls/lookup-types';
	import { getShell } from '../kernel/shell-state.svelte';
	import { getViewHost } from '../kernel/view-host';
	import { getWorkbench } from '../kernel/workbench.svelte';
	import BulkBar from './BulkBar.svelte';
	import DataTable from './DataTable.svelte';
	import FilterChips from './FilterChips.svelte';
	import { inPanel } from './filter-values';
	import { ListColumns } from './list-columns.svelte';
	import { ListEdits } from './list-edits.svelte';
	import { ListGroups } from './list-groups.svelte';
	import { pageSize } from './list-prefs';
	import { moveItem } from '../utils/move-item';
	import { listUrl, pageNumber } from './list-query';
	import LiveLine from './LiveLine.svelte';
	import ListFooter from './ListFooter.svelte';
	import ListToolbar from './ListToolbar.svelte';
	import QuickLook from './QuickLook.svelte';
	import RecordPreview from './RecordPreview.svelte';
	import { nextSort, parseSort, sortRows } from './sort-rows';
	import ConfirmDialog from '../controls/ConfirmDialog.svelte';
	import type {
		BulkAction,
		Column,
		ListFilter,
		ListLabels,
		ListPage,
		ListPrimary,
		ListQuery,
		RowAction,
		RowGrouping,
		RowMove,
		RowState
	} from './types';

	interface Props {
		/** The view's own address, like `/customers`. */
		base: string;
		/** The address's query string (ViewProps.query). */
		query: URLSearchParams;
		load: (query: ListQuery) => Promise<ListPage<T>>;
		columns: Column<T>[];
		/** Where a row leads, in its own tab. Leave out for a list that has no detail page. */
		rowHref?: (row: T) => string;
		labels: ListLabels;
		filters?: ListFilter[];
		/** Puts the rows of every page in groups, unless the person groups them by a column. */
		grouping?: RowGrouping<T>;
		/** What there is to say about a row right now: it is being saved, it failed, it stands out. */
		rowState?: (row: T) => RowState | undefined;
		/** The one main action of the page. Shown only when given, so permissions decide upstream. */
		primary?: ListPrimary;
		/** The page's own buttons, at the end of the tool row and before `primary`. */
		toolbar?: Snippet;
		/** What must be known before using the list, each a `Message`: a line under the tool row. */
		notice?: Snippet;
		/** Rows per page until the person or the address (`size=40`) says otherwise. */
		limit?: number;
		/** What a row is called to commands: the right click menu offers those placed for this type. */
		kind?: string;
		/** Actions on the ticked rows. Giving any adds the tick column and the bulk bar. */
		bulk?: BulkAction[];
		/** A row's name, like its number: for screen readers, and for its tab until the page is there.
		 *  Needed with `bulk`. */
		rowName?: (row: T) => string;
		/** Buttons at the end of the row that is pointed at, and on every card of a phone. */
		rowActions?: (row: T) => RowAction[];
		/** Pressing a row shows it in the quick look at the right edge of the list; Ctrl/Cmd+press or double
		 *  press opens it in a tab. On wherever there are `rowHref` and `labels.quick`, but not on a phone.
		 *  `false` is for rows that open something as wide as the window, like a sheet to print. */
		quick?: boolean;
		/** What a press on a row does in place of the quick look, like opening a conversation in the right
		 *  panel. Ctrl/Cmd+press and double press still open the tab, and on a phone every press does. */
		onpress?: (row: T) => void;
		/** What the quick look says about the pressed row. Without it: the record's own view in its narrow
		 *  form, and where a kind has none, the columns, each with its name. */
		look?: Snippet<[T]>;
		/** Lets people put the rows in their own order: by a handle, or with Alt and the arrow keys. The
		 *  row moves at once and goes back when this throws. Off while the list is sorted, searched or
		 *  filtered, where a place says nothing about the whole list. */
		onmove?: (move: RowMove) => unknown;
		/** What this list shows, like `orders`. `workbench.invalidate('orders')` reads only the lists that name
		 *  it; without a scope only a full invalidate reads this list. */
		scope?: string;
	}

	const {
		base,
		query,
		load,
		columns: allColumns,
		rowHref,
		labels,
		filters = [],
		grouping: ownGroups,
		rowState,
		primary,
		toolbar,
		notice,
		limit: defaultLimit = 20,
		kind = 'row',
		bulk = [],
		rowName,
		rowActions,
		quick = true,
		onpress,
		look,
		onmove,
		scope
	}: Props = $props();

	const workbench = getWorkbench();
	const columns = $derived(allColumns.filter((column) => workbench.has(column.part)));
	const viewHost = getViewHost();
	const shell = getShell();

	// The address says everything about what is shown, so a list can be linked, saved and restored.
	const search = $derived(query.get('q') ?? '');
	const page = $derived(pageNumber(query.get('page')));
	const sortParam = $derived(query.get('sort') ?? '');
	const groupParam = $derived(query.get('group') ?? '');
	const sizeParam = $derived(query.get('size') ?? '');
	const chosen = $derived(
		Object.fromEntries(filters.map((f) => [f.name, query.get(f.name) ?? '']))
	);
	const limit = $derived(pageSize(sizeParam, defaultLimit));
	const go = (next: Record<string, string>, to = 1) =>
		workbench.host.navigate(
			listUrl(
				base,
				{
					q: search,
					...chosen,
					...(lookId ? { peek: lookId } : {}),
					...(sortParam ? { sort: sortParam } : {}),
					...(groupParam ? { group: groupParam } : {}),
					...(sizeParam ? { size: sizeParam } : {}),
					...next
				},
				to
			),
			{ reset: false }
		);

	// While this list is in front, the top search box searches it.
	$effect(() => {
		if (!viewHost?.active) return;
		const tabId = viewHost.tabId;
		const tab = workbench.tabs.tabs.find((t) => t.id === tabId);
		workbench.search = {
			tabId,
			label: tab?.title ?? labels.table,
			value: search,
			set: (value) => go({ q: value.trim() })
		};
		return () => {
			if (workbench.search?.tabId === tabId) workbench.search = undefined;
		};
	});

	let result = $state<ListPage<T> | undefined>();
	let failed = $state(false);
	/** What the rows on screen answer to. */
	let answered = $state('');
	let failure = $state('');
	let loading = $state(false);

	// Reloads when what is asked for changes, and not when a filter only got a new name or a count. The
	// previous rows stay until the new ones arrive, so the table does not blink on every keystroke.
	const serverSort = $derived(columns.some((column) => column.sort === true));
	const wanted = $derived(
		JSON.stringify([base, search, chosen, page, limit, serverSort ? sortParam : ''])
	);
	const onScreen = $derived(viewHost?.visible ?? true);
	let asked = '';
	$effect(() => {
		const token = `${workbench.revisionOf(scope)} ${wanted}`;
		// A list in a hidden tab loads when it is shown again. Otherwise one change on the server makes
		// every open tab load at the same moment.
		if (!onScreen || token === asked) return;
		asked = token;
		const question = wanted;
		const current = () => token === asked;
		untrack(() => {
			loading = true;
			failed = false;
			load({ search, filters: { ...chosen }, page, limit, ...(serverSort ? { sort } : {}) })
				.then((next) => {
					if (!current()) return;
					result = next;
					answered = question;
				})
				.catch((error) => {
					if (!current()) return;
					failed = true;
					failure = labels.failedWith?.(error) ?? labels.failed;
				})
				.finally(() => current() && (loading = false));
		});
	});

	// Sorting orders the rows that were loaded, so on a list paged by the server it orders the page in
	// view. A list that hands over more rows than one page holds is paged here, after sorting.
	const sort = $derived(parseSort(sortParam));
	const edits = new ListEdits<T>({
		find: (id) => result?.items.find((row) => row.id === id),
		replace: (row) => {
			if (!result) return;
			result = { ...result, items: result.items.map((one) => (one.id === row.id ? row : one)) };
		},
		failed: (error, id) => {
			if (!saysError(id))
				workbench.panel.notify(
					'error',
					labels.failedWith?.(error) ?? labels.edit?.failed ?? labels.failed
				);
		},
		settled: () => workbench.invalidate(scope)
	});
	let gone = false;
	$effect(() => () => void (gone = true));
	/** The row is on screen and shows an error of its own. */
	function saysError(id: string) {
		if (gone || !onScreen) return false;
		const block = groups?.find(({ rows }) => rows.some((row) => row.id === id));
		if (block && block.id !== null && !block.open) return false;
		const row = rows.find((row) => row.id === id);
		return !!row && rowState?.(row)?.status?.kind === 'error';
	}
	function editCell(row: T, column: Column<T>, text: string, option?: LookupOption) {
		const taken = !!column.edit && edits.add(row, column.edit, text, option);
		if (!taken && labels.edit) {
			const invalid = column.edit?.invalid;
			const why = typeof invalid === 'function' ? invalid(row, text) : invalid;
			workbench.panel.notify('error', why ?? labels.edit.invalid);
		}
		return taken;
	}
	// Grouped, a list that has all its rows shows them all: a group cut in two by a page says little.
	const groupColumn = $derived(
		labels.group && columns.find(({ id, group }) => group && id === groupParam)
	);
	const by = $derived(groupColumn ?? ownGroups);
	const grouping = $derived(by && new ListGroups(base, by));
	// The list's own groups go over pages, as long as there is more than one.
	const whole = $derived(
		!!result &&
			result.items.length >= result.total &&
			(!!groupColumn || !ownGroups || result.total <= limit)
	);
	// A row keeps its element while the page is read again: the key is its id.
	const fresh = $derived(result?.live?.fresh ?? []);
	const goneIds = $derived(new Set(result?.live?.gone ?? []));
	const told = (row: T): RowState | undefined =>
		goneIds.has(row.id) && labels.live
			? { tone: 'muted', status: { kind: 'gone', text: labels.live.gone } }
			: rowState?.(row);
	function showFresh() {
		const more = result?.live?.take() ?? [];
		if (!result || more.length === 0) return;
		result = { ...result, items: [...more, ...result.items], total: result.total + more.length };
	}
	const rows = $derived.by(() => {
		const all = sortRows(edits.over(result?.items ?? []), columns, serverSort ? [] : sort);
		if (grouping && whole) return all;
		return all.length > limit ? all.slice((page - 1) * limit, page * limit) : all;
	});

	const groups = $derived(grouping?.of(rows, sort, whole));
	// As they stand on the screen, for going from one to the next.
	const inOrder = $derived(groups?.flatMap((group) => group.rows) ?? rows);

	let checked = $state(new Set<string>());
	// Ticks never outlive the rows they were made on.
	$effect(() => {
		void wanted;
		checked = new Set();
	});

	let bulkRequest = $state<string>();

	// What the Edit menu offers on this list: select every row, and the bulk actions once rows are
	// ticked. The commands belong to this tab, so they only apply while it is in front.
	$effect(() => {
		// Only the list in front has them, so the menu never holds the rows of another tab.
		if (!viewHost?.active || !labels.bulk || bulk.length === 0) return;
		const tab = viewHost.tabId;
		const here = `editor.tab == '${tab}'`;
		const own = labels.bulk;
		const offs = [
			workbench.command({
				id: `edit.selectRows.${tab}`,
				title: own.selectAll,
				menu: 'edit',
				group: 'select',
				when: here,
				run: () => (checked = new Set(result?.items.map((row) => row.id)))
			}),
			...bulk.map((action) =>
				workbench.command({
					id: `edit.bulk.${tab}.${action.id}`,
					title: action.label,
					menu: 'edit',
					group: 'rows',
					when: `${here} && list.checked > 0`,
					run: () => (bulkRequest = action.id)
				})
			)
		];
		return () => offs.forEach((off) => off());
	});
	$effect(() => {
		if (viewHost?.active) workbench.context.set('list.checked', checked.size);
	});

	let asking = $state.raw<RowAction>();
	async function act(action: RowAction) {
		await action.run();
		workbench.invalidate(scope);
	}
	// A bulk action with an icon is offered for one row too.
	const onRow = $derived(bulk.filter((action) => action.icon && labels.bulk));
	const actionsOf = $derived(
		rowActions || onRow.length > 0
			? (row: T): RowAction[] => [
					...(rowActions?.(row) ?? []),
					...onRow.map((action) => ({
						id: action.id,
						label: action.label,
						icon: action.icon!,
						danger: action.danger,
						primary: action.primary,
						confirm: action.confirm?.(1),
						run: () => runBulk(workbench, action, [row.id], labels.bulk!)
					}))
				]
			: undefined
	);

	const arranged = $derived(
		new ListColumns(
			base,
			() => columns,
			() => labels.columns?.arrange
		)
	);

	// Moves reach the server one after another, and the list loads again after the last one.
	let moves = Promise.resolve();
	let waiting = 0;
	const still = $derived(
		!!grouping || !!sortParam || !!search || Object.values(chosen).some(Boolean)
	);
	function moveRow(id: string, index: number) {
		const before = result;
		if (!before || !onmove) return;
		const place = (page - 1) * limit + index;
		// A list that hands over all its rows is paged here, so its rows count from the first page.
		const all = before.items.length > limit;
		result = { ...before, items: moveItem(before.items, id, all ? place : index) };
		const now = result;
		waiting++;
		moves = moves
			.then(() => onmove({ id, index: place }))
			.then(
				() => undefined,
				() => {
					if (result === now) result = before;
				}
			)
			.finally(() => {
				if (--waiting === 0) workbench.invalidate();
			});
	}

	// The pressed row, kept in the address as `peek=<id>`.
	const lookOn = $derived(quick && !onpress && !!rowHref && !!labels.quick && !shell?.mobile);
	const lookId = $derived(lookOn ? (query.get('peek') ?? '') : '');
	const lookIndex = $derived(inOrder.findIndex((row) => row.id === lookId));
	const lookRow = $derived(lookIndex >= 0 ? inOrder[lookIndex] : undefined);
	const lookAt = (index: number) => {
		const row = inOrder[index];
		if (row) go({ peek: row.id }, page);
	};
	const openTab = (row: T) => rowHref && workbench.open(rowHref(row), rowName?.(row));
	const showRow = (row: T) => {
		if (onpress && !shell?.mobile) onpress(row);
		else if (lookOn) go({ peek: row.id }, page);
		else openTab(row);
	};
	let root = $state<HTMLElement>();
</script>

{#if asking}
	<ConfirmDialog
		bind:open={() => true, (open) => !open && (asking = undefined)}
		title={asking.confirm ?? asking.label}
		confirmLabel={asking.label}
		cancelLabel={labels.bulk?.cancel}
		danger={asking.danger}
		onconfirm={() => {
			const action = asking;
			asking = undefined;
			if (action) void act(action);
		}}
	/>
{/if}

{#snippet bulkBar()}
	{#if checked.size > 0 && labels.bulk}
		<BulkBar actions={bulk} bind:checked bind:request={bulkRequest} labels={labels.bulk} />
	{/if}
{/snippet}

{#snippet body()}
	{#if notice}<div class="miral-notices shrink-0">{@render notice()}</div>{/if}
	{#if labels.filters}
		<FilterChips
			filters={filters.filter((filter) => inPanel(filter, shell?.mobile))}
			{chosen}
			labels={labels.filters}
			onchange={go}
		/>
	{/if}
	{#if failed}
		<p role="alert" class="p-4 text-danger md:p-(--miral-pad)">{failure || labels.failed}</p>
	{/if}
	<!-- Reading the same rows again may fail, and they are still worth having. -->
	{#if result && (!failed || answered === wanted)}
		{#if fresh.length > 0 && labels.live}
			<LiveLine
				text={labels.live.fresh(fresh.length)}
				action={labels.live.show}
				onshow={showFresh}
			/>
		{/if}
		<DataTable
			{rows}
			{groups}
			onfold={(id) => grouping?.toggle(id)}
			groupLine={groupColumn ? undefined : ownGroups?.line}
			rowState={told}
			columns={arranged.shown}
			pinned={arranged.pinned}
			columnTools={arranged.tools}
			onmove={onmove && moveRow}
			{still}
			{rowName}
			onedit={labels.edit && editCell}
			editHint={labels.edit?.hint}
			{sort}
			onsort={(id, add) => go({ sort: nextSort(sort, id, add) }, serverSort ? 1 : page)}
			sortHint={labels.sortHint}
			label={labels.table}
			selectable={bulk.length > 0}
			bind:checked
			checkLabels={bulk.length > 0 && labels.bulk
				? { all: labels.bulk.selectAll, row: (row: T) => rowName?.(row) ?? row.id }
				: undefined}
			selected={lookId || null}
			onselect={rowHref ? showRow : undefined}
			onopen={rowHref ? openTab : undefined}
			onpoint={rowHref ? (row: T) => workbench.preload(rowHref(row)) : undefined}
			actions={actionsOf}
			actionsLabel={labels.rowActions}
			onaction={(action) => (action.confirm ? (asking = action) : void act(action))}
			oncontext={(row: T, event: MouseEvent) =>
				workbench.contextMenu(event, {
					...row,
					type: kind,
					...(rowHref ? { href: rowHref(row) } : {})
				})}
		>
			{#snippet empty()}
				<p class="p-4 text-muted-foreground">{labels.empty}</p>
			{/snippet}
		</DataTable>
		<ListFooter {labels} {page} {limit} total={result.total} whole={!!grouping && whole} {go} />
	{/if}
{/snippet}

{#snippet details(row: T)}
	<dl class="m-0 grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)] gap-x-4 gap-y-3">
		{#each columns as column (column.id)}
			<dt class="text-muted-foreground">{column.header}</dt>
			<dd class="m-0 min-w-0">{@render column.cell(row)}</dd>
		{/each}
	</dl>
{/snippet}

<!-- The list fills the page edge to edge: its header on the tab strip's line, the table right under it,
     and the quick look at the right edge, under the header. -->
<div bind:this={root} class="miral-collection -m-4 grid md:-m-(--miral-pad)">
	<div class="flex min-h-0 min-w-0 flex-col" aria-busy={loading}>
		<ListToolbar
			{base}
			{labels}
			{search}
			{filters}
			{chosen}
			sort={sortParam}
			group={groupColumn ? groupParam : ''}
			columns={arranged}
			total={result?.total}
			{primary}
			own={toolbar}
			bulk={bulkBar}
			selecting={checked.size > 0 && !!labels.bulk}
			grid={() => root?.querySelector('.miral-datagrid')}
			reload={() => workbench.reload()}
			{go}
		/>
		{#if lookOn && labels.quick}
			<QuickLook
				labels={labels.quick}
				open={!!lookRow}
				name={lookRow && rowName?.(lookRow)}
				previous={lookIndex > 0 ? () => lookAt(lookIndex - 1) : undefined}
				next={lookIndex >= 0 && lookIndex < inOrder.length - 1
					? () => lookAt(lookIndex + 1)
					: undefined}
				onopentab={() => lookRow && openTab(lookRow)}
				onclose={() => go({ peek: '' }, page)}
			>
				{@render body()}
				{#snippet row()}
					{#if lookRow}
						{#if look}
							{@render look(lookRow)}
						{:else if rowHref && workbench.views.resolve(rowHref(lookRow))}
							<RecordPreview
								href={rowHref(lookRow)}
								owner={viewHost?.tabId}
								loadError={labels.failed}
							/>
						{:else}
							{@render details(lookRow)}
						{/if}
					{/if}
				{/snippet}
			</QuickLook>
		{:else}
			{@render body()}
		{/if}
	</div>
</div>
