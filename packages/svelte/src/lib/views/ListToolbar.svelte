<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';
	import { DownloadIcon, RefreshCwIcon } from '@lucide/svelte';
	import { Input } from '@ui-sdk/svelte/input';
	import {
		Select,
		SelectContent,
		SelectItem,
		SelectLabel,
		SelectTrigger,
		SelectValue
	} from '@ui-sdk/svelte/select';
	import { getShell } from '../kernel/shell-state.svelte';
	import { getViewHost } from '../kernel/view-host';
	import { getWorkbench } from '../kernel/workbench.svelte';
	import ColumnsMenu from './ColumnsMenu.svelte';
	import FilterPanel from './FilterPanel.svelte';
	import GroupMenu from './GroupMenu.svelte';
	import { download, gridToCsv } from './export-grid';
	import type { ListColumns } from './list-columns.svelte';
	import { inPanel } from './filter-values';
	import { listUrl } from './list-query';
	import SavedViews from './SavedViews.svelte';
	import TabHeader from './TabHeader.svelte';
	import type { ListFilter, ListLabels, ListPrimary, RecordAction } from './types';

	interface Props {
		base: string;
		labels: ListLabels;
		search: string;
		filters: ListFilter[];
		/** The chosen value of each filter. */
		chosen: Record<string, string>;
		sort: string;
		/** The column the rows are grouped by, or ''. */
		group: string;
		columns: ListColumns<T>;
		/** How many rows the list has, once it is known. */
		total?: number;
		primary?: ListPrimary;
		/** The page's own buttons. */
		own?: Snippet;
		/** The actions on the ticked rows. */
		bulk?: Snippet;
		/** Rows are ticked: the header shows only the bulk bar. */
		selecting?: boolean;
		/** The list's table, where the export reads the rows from. */
		grid: () => Element | null | undefined;
		/** Reloads the list. */
		reload: () => unknown;
		/** Changes the list's address. */
		go: (next: Record<string, string>) => void;
	}
	const {
		base,
		labels,
		search,
		filters,
		chosen,
		sort,
		group,
		columns,
		total,
		primary,
		own,
		bulk,
		selecting,
		grid,
		reload,
		go
	}: Props = $props();

	const groupable = $derived(labels.group ? columns.all.filter((column) => column.group) : []);

	const shell = getShell();
	const workbench = getWorkbench();
	const viewHost = getViewHost();
	const canWrite = $derived(!viewHost || workbench.mayWrite(viewHost.tabId));
	/** A phone and a header too narrow for the selects have the filters in the panel. */
	const inside = (width: number) => !!labels.filters && (!!shell?.mobile || width < 1100);
	const wanted = (width: number) => filters.filter((filter) => inPanel(filter, inside(width)));

	let searchBox: HTMLElement | undefined = $state();
	function slash(event: KeyboardEvent) {
		if (event.key !== '/' || event.ctrlKey || event.metaKey) return;
		if ((event.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return;
		if (viewHost && !viewHost.active) return;
		event.preventDefault();
		if (viewHost) workbench.host.palette('pages');
		else searchBox?.querySelector('input')?.focus();
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		const value = new FormData(event.currentTarget as HTMLFormElement).get('q');
		go({ q: typeof value === 'string' ? value.trim() : '' });
	}

	/** Saves the rows as they stand in the table, with the columns in view. */
	function save() {
		const table = grid();
		if (table) download(`${base.replaceAll('/', '') || 'list'}.csv`, gridToCsv(table));
	}

	const actions = $derived<RecordAction[]>([
		...(labels.export
			? [{ id: 'export', label: labels.export, icon: DownloadIcon, run: save }]
			: []),
		...(labels.refresh
			? [
					{
						id: 'refresh',
						label: labels.refresh,
						icon: RefreshCwIcon,
						menu: true,
						run: () => void reload()
					}
				]
			: [])
	]);
</script>

<svelte:window onkeydown={slash} />

{#snippet lead(width: number)}
	<!-- In the app shell the top search box searches this list; a list shown alone has its own. -->
	{#if !viewHost}
		<form bind:this={searchBox} onsubmit={submit} class="w-64 max-w-full">
			<Input
				name="q"
				type="search"
				defaultValue={search}
				placeholder={labels.search}
				aria-label={labels.search}
			/>
		</form>
	{/if}
	{#each filters as filter (filter.name)}
		{#if 'items' in filter && !inPanel(filter, inside(width))}
			<Select
				items={filter.items}
				value={chosen[filter.name]}
				onValueChange={(value) => go({ [filter.name]: typeof value === 'string' ? value : '' })}
			>
				<SelectLabel class="sr-only">{filter.label}</SelectLabel>
				<SelectTrigger class="w-44"><SelectValue /></SelectTrigger>
				<SelectContent>
					{#each filter.items as item (item.value)}
						<SelectItem value={item.value}>{item.label}</SelectItem>
					{/each}
				</SelectContent>
			</Select>
		{/if}
	{/each}
	{#if labels.filters && wanted(width).length > 0}
		<FilterPanel filters={wanted(width)} {chosen} labels={labels.filters} onchange={go} />
	{/if}
{/snippet}

{#snippet tools(compact: boolean)}
	{#if !compact}
		{#if labels.views}
			<SavedViews
				storageKey={`miral-views:${base}`}
				current={listUrl(base, { q: search, ...chosen, sort, group })}
				labels={labels.views}
				onapply={(url) => workbench.host.navigate(url)}
			/>
		{/if}
		{#if labels.group && groupable.length > 0}
			<GroupMenu
				{...labels.group}
				columns={groupable}
				value={group}
				onchange={(id) => go({ group: id })}
			/>
		{/if}
		{#if labels.columns}
			<ColumnsMenu {columns} label={labels.columns.label} reset={labels.columns.reset} />
		{/if}
	{/if}
{/snippet}

<TabHeader
	count={total}
	{lead}
	{tools}
	{bulk}
	{selecting}
	end={own}
	{actions}
	moreLabel={labels.more}
	cancelLabel={labels.bulk?.cancel}
	primary={primary && canWrite
		? {
				label: primary.label,
				run: () => primary.href && workbench.open(primary.href),
				choices: primary.choices,
				onchoose: primary.onchoose
			}
		: undefined}
/>
