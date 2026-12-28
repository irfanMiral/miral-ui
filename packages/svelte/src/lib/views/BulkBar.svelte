<script lang="ts">
	import { EllipsisIcon, XIcon } from '@lucide/svelte';
	import { Button } from '@ui-sdk/svelte/button';
	import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/svelte/menu';
	import IconButton from '../components/IconButton.svelte';
	import ConfirmDialog from '../controls/ConfirmDialog.svelte';
	import { getPageLabels } from '../kernel/page-labels';
	import { getWorkbench } from '../kernel/workbench.svelte';
	import { runBulk } from './run-bulk';
	import type { BulkAction, ListLabels } from './types';

	interface Props {
		actions: BulkAction[];
		/** The ticked row ids. */
		checked: Set<string>;
		labels: NonNullable<ListLabels['bulk']>;
		/** The id of an action another part (the Edit menu) asks to run on the ticked rows. */
		request?: string;
	}
	let { actions, checked = $bindable(), labels, request = $bindable() }: Props = $props();

	const workbench = getWorkbench();
	let asking = $state<BulkAction>();
	let working = $state(false);
	const more = getPageLabels()?.more ?? '';

	/** The room for the actions; -1 until it was measured, 0 when there is none. */
	let room = $state(-1);
	/** The width of the whole bar; a phone gets the clear button as an icon. */
	let whole = $state(0);
	let ruler: HTMLElement | undefined = $state();
	let sizes = $state.raw<number[]>([]);
	const GAP = 8;
	/** The width of the "..." button. */
	const MENU = 36;

	// How wide each action is. Read again when the actions change (their words may too).
	$effect(() => {
		void actions.map((one) => one.label);
		if (!ruler) return;
		const list = ruler;
		const read = () =>
			(sizes = ([...list.children] as HTMLElement[]).map((kid) => kid.offsetWidth));
		read();
		const seen = new ResizeObserver(read);
		for (const kid of list.children) seen.observe(kid);
		return () => seen.disconnect();
	});

	/** How many actions, from the first, stand in the bar. */
	const count = $derived.by(() => {
		const all = actions.length;
		if (room < 0 || sizes.length !== all) return all;
		const total = sizes.reduce((sum, size) => sum + size, 0) + GAP * (all - 1);
		if (total <= room) return all;
		let used = 0;
		let kept = 0;
		for (const [at, size] of sizes.entries()) {
			const next = used + size + (at ? GAP : 0);
			if (next + GAP + MENU > room) break;
			used = next;
			kept = at + 1;
		}
		return kept;
	});
	const shown = $derived(actions.slice(0, count));
	const rest = $derived(actions.slice(count));

	const start = (action: BulkAction) => (action.confirm ? (asking = action) : void run(action));

	$effect(() => {
		if (!request) return;
		const action = actions.find((one) => one.id === request);
		request = undefined;
		if (action) start(action);
	});

	async function run(action: BulkAction) {
		const ids = [...checked];
		working = true;
		try {
			await runBulk(workbench, action, ids, labels);
			checked = new Set();
			workbench.invalidate();
		} finally {
			working = false;
		}
	}
</script>

<!-- Stands in the header while rows are ticked. The first actions that fit stand in the bar, the rest
     are in the "..." menu: nothing is cut, at any width. -->
<div
	role="toolbar"
	aria-label={labels.selected(checked.size)}
	class="flex w-full min-w-0 items-center gap-2"
	bind:clientWidth={whole}
>
	<span class="font-medium whitespace-nowrap">{labels.selected(checked.size)}</span>
	<div class="relative flex min-w-9 flex-1 items-center gap-2" bind:clientWidth={room}>
		{#each shown as action (action.id)}
			<Button
				type="button"
				data-variant={action.danger ? 'destructive' : 'outline'}
				disabled={working}
				onclick={() => start(action)}
			>
				{action.label}
			</Button>
		{/each}
		{#if rest.length > 0}
			<Menu onAction={(id) => start(actions.find((one) => one.id === id)!)}>
				<MenuTrigger class="miral-iconbutton" aria-label={more} title={more} disabled={working}>
					<EllipsisIcon aria-hidden="true" class="size-4" />
				</MenuTrigger>
				<MenuContent>
					{#each rest as action (action.id)}
						<MenuItem value={action.id} class={action.danger ? 'text-danger' : undefined}>
							{action.label}
						</MenuItem>
					{/each}
				</MenuContent>
			</Menu>
		{/if}
		<!-- The same buttons, unseen, to know how wide each one is. -->
		<div
			bind:this={ruler}
			aria-hidden="true"
			inert
			class="pointer-events-none invisible absolute start-0 top-0 flex items-center gap-2 whitespace-nowrap"
		>
			{#each actions as action (action.id)}
				<Button type="button" data-variant="outline" tabindex={-1}>{action.label}</Button>
			{/each}
		</div>
	</div>
	{#if whole > 0 && whole < 560}
		<IconButton icon={XIcon} label={labels.clear} onclick={() => (checked = new Set())} />
	{:else}
		<Button type="button" data-variant="ghost" onclick={() => (checked = new Set())}>
			{labels.clear}
		</Button>
	{/if}
</div>

{#if asking}
	<ConfirmDialog
		bind:open={() => true, (open) => !open && (asking = undefined)}
		title={asking.confirm?.(checked.size) ?? asking.label}
		confirmLabel={asking.label}
		cancelLabel={labels.cancel}
		danger={asking.danger}
		onconfirm={() => {
			const action = asking;
			asking = undefined;
			if (action) void run(action);
		}}
	/>
{/if}
