<script lang="ts">
	import { EllipsisIcon, ListFilterIcon } from '@lucide/svelte';
	import { Popover, PopoverContent, PopoverTrigger } from '@ui-sdk/svelte/popover';
	import type { Snippet } from 'svelte';
	import { getPageLabels } from '../kernel/page-labels';

	/** `buttons`: a page's own buttons, which are no filters. */
	const { children, buttons = false }: { children: Snippet; buttons?: boolean } = $props();
	const label = $derived(getPageLabels()?.[buttons ? 'more' : 'tools'] ?? '');

	let room = $state(0);
	let row: HTMLElement | undefined = $state();
	let button = $state(96);
	// How wide each control is when it stands in the row. Kept while a control is folded, because then
	// it cannot be measured.
	let sizes = $state.raw<number[]>([]);
	const GAP = 8;

	/** The controls of a row: what floats beside them (the content of a popover) is not one. */
	function controls(list: HTMLElement | undefined) {
		return ([...(list?.children ?? [])] as HTMLElement[]).filter(
			(kid) => !['fixed', 'absolute'].includes(getComputedStyle(kid).position)
		);
	}

	function measure(list: HTMLElement) {
		const kids = controls(list);
		const next = kids.map((kid, at) =>
			kid.hasAttribute('data-folded') ? (sizes[at] ?? 0) : kid.offsetWidth
		);
		if (next.length !== sizes.length || next.some((size, at) => size !== sizes[at])) sizes = next;
	}

	$effect(() => {
		if (!row) return;
		const list = row;
		measure(list);
		// The row has a fixed share of the header, so only its parts tell when they grow.
		const seen = new ResizeObserver(() => measure(list));
		const follow = () => {
			seen.disconnect();
			for (const child of controls(list)) seen.observe(child);
			measure(list);
		};
		follow();
		const changes = new MutationObserver(follow);
		changes.observe(list, { childList: true });
		return () => {
			seen.disconnect();
			changes.disconnect();
		};
	});

	// How many controls from the start stay in the row. What goes first is the last one, so the first
	// (the period, the search) stays as long as it fits.
	const count = $derived.by(() => {
		const all = sizes.length;
		if (room <= 0 || all === 0) return all;
		if (sizes.reduce((sum, size) => sum + size, 0) + GAP * (all - 1) <= room) return all;
		let used = 0;
		let kept = 0;
		for (const [at, size] of sizes.entries()) {
			const next = used + size + (at ? GAP : 0);
			if (next + GAP + button > room) break;
			used = next;
			kept = at + 1;
		}
		return kept;
	});
	const folded = $derived(count < sizes.length);

	function hide(list: HTMLElement | undefined, when: (at: number) => boolean) {
		controls(list).forEach((kid, at) => {
			kid.toggleAttribute('data-folded', when(at));
		});
	}
	// `count` is read here, not inside `hide`: a row without controls yet must still follow it.
	$effect(() => {
		const kept = count;
		void sizes;
		hide(row, (at) => at >= kept);
	});
	let panel: HTMLElement | undefined = $state();
	$effect(() => {
		const kept = count;
		hide(panel, (at) => at < kept);
	});
</script>

<!-- One row, always: what does not fit goes behind one button, last control first. It never wraps and is
     never cut. -->
<div class="flex min-w-0 flex-1 items-center gap-2" bind:clientWidth={room}>
	<div
		bind:this={row}
		class="flex min-w-0 items-center gap-2 overflow-hidden whitespace-nowrap *:max-w-none! *:shrink-0 *:flex-nowrap [&>[data-folded]]:hidden"
	>
		{@render children()}
	</div>
	{#if folded}
		<span class="shrink-0" bind:clientWidth={button}>
			<Popover>
				{#if buttons}
					<PopoverTrigger class="miral-iconbutton" aria-label={label} title={label}>
						<EllipsisIcon aria-hidden="true" />
					</PopoverTrigger>
				{:else}
					<PopoverTrigger data-variant="outline" class="miral-filterbutton">
						<ListFilterIcon aria-hidden="true" />
						<span>{label}</span>
					</PopoverTrigger>
				{/if}
				<PopoverContent align={buttons ? 'end' : 'start'} class="miral-toolspanel">
					<div bind:this={panel} class="contents [&>[data-folded]]:hidden">
						{@render children()}
					</div>
				</PopoverContent>
			</Popover>
		</span>
	{/if}
</div>
