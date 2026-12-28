<script lang="ts">
	import {
		Select,
		SelectContent,
		SelectItem,
		SelectLabel,
		SelectTrigger,
		SelectValue
	} from '@ui-sdk/svelte/select';
	import Pagination from '../controls/Pagination.svelte';
	import { PAGE_SIZES, savePageSize } from './list-prefs';
	import type { ListLabels } from './types';

	interface Props {
		labels: ListLabels;
		page: number;
		/** Rows per page. */
		limit: number;
		total: number;
		/** Every row is in view at once, so there is nothing to page. */
		whole?: boolean;
		/** Changes the list's address. */
		go: (next: Record<string, string>, page?: number) => void;
	}
	const { labels, page, limit, total, whole = false, go }: Props = $props();

	const pageCount = $derived(whole ? 1 : Math.max(1, Math.ceil(total / limit)));
	const from = $derived(total === 0 ? 0 : whole ? 1 : (page - 1) * limit + 1);
	const to = $derived(whole ? total : Math.min(page * limit, total));
</script>

<!-- Fixed under the rows, like the toolbar above them: only the rows scroll. -->
<div
	class="miral-toolbar flex h-(--miral-bar) shrink-0 flex-wrap items-center gap-3 border-t border-border bg-surface px-4 md:px-(--miral-pad)"
>
	<span class="text-xs text-muted-foreground tabular-nums">{labels.summary(from, to, total)}</span>
	<span class="ms-auto"></span>
	{#if labels.perPage && !whole}
		<Select
			items={PAGE_SIZES.map((n) => ({ value: String(n), label: String(n) }))}
			value={String(limit)}
			onValueChange={(value) => {
				if (typeof value !== 'string') return;
				savePageSize(value);
				go({ size: value });
			}}
		>
			<SelectLabel class="text-xs font-normal text-muted-foreground">{labels.perPage}</SelectLabel>
			<SelectTrigger class="w-20 min-w-20">
				<SelectValue />
			</SelectTrigger>
			<SelectContent>
				{#each PAGE_SIZES as n (n)}
					<SelectItem value={String(n)}>{n}</SelectItem>
				{/each}
			</SelectContent>
		</Select>
	{/if}
	{#if pageCount > 1}
		<Pagination
			aria-label={labels.pagination}
			previousLabel={labels.previous}
			nextLabel={labels.next}
			{pageCount}
			{page}
			onPageChange={(next) => go({}, next)}
		/>
	{/if}
</div>
