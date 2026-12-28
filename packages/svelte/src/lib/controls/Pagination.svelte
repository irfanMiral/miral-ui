<script lang="ts">
	import {
		Pagination as Root,
		PaginationEllipsis,
		PaginationItem,
		PaginationLink,
		PaginationList,
		PaginationNext,
		PaginationPrevious
	} from '@ui-sdk/svelte/pagination';

	interface Props {
		/** The current page, from 1. */
		page?: number;
		pageCount: number;
		disabled?: boolean;
		previousLabel?: string;
		nextLabel?: string;
		'aria-label'?: string;
		onPageChange?: (page: number) => void;
	}

	let {
		page = $bindable(1),
		pageCount,
		disabled,
		previousLabel = 'Previous',
		nextLabel = 'Next',
		'aria-label': ariaLabel = 'Pagination',
		onPageChange
	}: Props = $props();
</script>

<Root
	{page}
	{pageCount}
	{disabled}
	aria-label={ariaLabel}
	onPageChange={(next: number) => {
		page = next;
		onPageChange?.(next);
	}}
>
	<PaginationList>
		{#snippet children(state)}
			<PaginationItem>
				<PaginationPrevious data-variant="ghost" aria-label={previousLabel} />
			</PaginationItem>
			{#each state.items as item (item)}
				<PaginationItem>
					{#if typeof item === 'number'}
						<PaginationLink data-variant="ghost" page={item} />
					{:else}
						<PaginationEllipsis />
					{/if}
				</PaginationItem>
			{/each}
			<PaginationItem>
				<PaginationNext data-variant="ghost" aria-label={nextLabel} />
			</PaginationItem>
		{/snippet}
	</PaginationList>
</Root>
