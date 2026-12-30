<script lang="ts">
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/svelte/menu';
	import type { Snippet } from 'svelte';
	import { getShell } from '../kernel/shell-state.svelte';
	import type { NavItem } from './types';

	interface Props {
		items: Omit<NavItem, 'href'>[];
		/** Id of the active module. */
		active: string | undefined;
		/** Choosing a module swaps or folds the sidebar; it does not navigate. */
		onselect: (id: string) => void;
		label: string;
		/** The phone's last entry, for the modules that do not fit in the bar. */
		more: string;
		/** Above the modules. Desktop only. */
		top?: Snippet;
		/** Below: account, theme, language. Desktop only; a phone shows it in the sidebar drawer. */
		bottom?: Snippet;
	}

	const { items, active, onselect, label, more, top, bottom }: Props = $props();

	/** The least width of an entry in the bottom bar, as `min-w-16`. */
	const SLOT = 64;
	const shell = getShell();
	let room = $state(0);
	const slots = $derived(shell?.mobile && room > 0 ? Math.floor(room / SLOT) : items.length);
	const folded = $derived(slots < items.length);
	// The open module always stays in the bar: it takes the last place when it would be folded away.
	const shown = $derived.by(() => {
		if (!folded) return items;
		const first = items.slice(0, Math.max(slots - 1, 0));
		const open = items.find((item) => item.id === active);
		return open && !first.includes(open) && first.length > 0
			? [...first.slice(0, -1), open]
			: first;
	});
	const rest = $derived(items.filter((item) => !shown.includes(item)));
	const entry =
		'relative flex h-11 w-full shrink-0 md:mx-auto md:w-11 flex-col items-center justify-center gap-0.5 rounded-md border-0 p-0 text-2xs leading-tight font-normal no-underline hover:text-foreground max-md:h-16 max-md:w-auto max-md:min-w-0 max-md:flex-1 max-md:px-1';
</script>

<!-- The activity bar: icons only on desktop, names in the tooltip. Below 768px the same buttons
     become a bottom bar with their names; the modules there is no room for are behind "more". -->
<div
	class="flex h-full flex-col items-center pb-1 max-md:h-16 max-md:flex-row max-md:gap-0 max-md:py-0"
>
	<div class="max-md:hidden">{@render top?.()}</div>
	<nav
		aria-label={label}
		bind:clientWidth={room}
		class="miral-chrome flex min-h-0 w-full [scrollbar-width:none] flex-col items-center overflow-y-auto max-md:flex-row max-md:overflow-hidden"
	>
		{#each shown as item (item.id)}
			{const current = $derived(item.id === active)}
			<button
				type="button"
				onclick={() => onselect(item.id)}
				aria-pressed={current}
				aria-label={item.label}
				title={item.label}
				class={[
					entry,
					current
						? 'bg-transparent text-foreground md:bg-(--miral-fill-strong)'
						: 'bg-transparent text-muted-foreground'
				]}
			>
				<item.icon class="size-6 stroke-[1.5] max-md:size-[26px]" aria-hidden="true" />
				<span class="hidden max-w-full truncate text-xs max-md:block">
					{item.label}
				</span>
				{#if typeof item.badge === 'function' ? item.badge() : item.badge}
					<span
						class="absolute top-1.5 right-1.5 min-w-4 rounded-full bg-primary px-1 text-center text-2xs text-primary-foreground"
					>
						{typeof item.badge === 'function' ? item.badge() : item.badge}
					</span>
				{/if}
			</button>
		{/each}
		{#if folded}
			<Menu onAction={(id: string) => onselect(id)}>
				<MenuTrigger aria-label={more} class={[entry, 'bg-transparent text-muted-foreground']}>
					<EllipsisIcon class="size-6 stroke-[1.5] max-md:size-[26px]" aria-hidden="true" />
					<span class="max-w-full truncate">{more}</span>
				</MenuTrigger>
				<MenuContent side="top" align="end" class="min-w-44">
					{#each rest as item (item.id)}
						<MenuItem value={item.id}>
							<item.icon aria-hidden="true" />
							{item.label}
						</MenuItem>
					{/each}
				</MenuContent>
			</Menu>
		{/if}
	</nav>
	<div class="mt-auto flex shrink-0 flex-col items-center gap-1 pb-1 max-md:hidden">
		{@render bottom?.()}
	</div>
</div>
