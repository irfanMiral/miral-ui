<script lang="ts">
	import { ChevronDownIcon, EllipsisIcon, PlusIcon } from '@lucide/svelte';
	import {
		AlertDialog,
		AlertDialogBackdrop,
		AlertDialogClose,
		AlertDialogContent,
		AlertDialogDescription,
		AlertDialogTitle
	} from '@ui-sdk/svelte/alert-dialog';
	import { Button } from '@ui-sdk/svelte/button';
	import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/svelte/menu';
	import { tick, type Snippet } from 'svelte';
	import IconButton from '../components/IconButton.svelte';
	import { getViewHost } from '../kernel/view-host';
	import { getWorkbench } from '../kernel/workbench.svelte';
	import { pageTitle, titleReader } from './page-head';
	import ToolsFold from './ToolsFold.svelte';
	import type { RecordAction } from './types';

	/** The width under which the header keeps only what a phone needs. */
	const COMPACT = 720;
	/** The width under which the main button is a plus: its words would leave no room for the title. */
	const TIGHT = 480;

	interface Props {
		/** Left out, the title of the tab. */
		title?: string;
		/** The parts of a record, as tabs, in the place of the title: its window tab names it. */
		sections?: Snippet;
		/** How many a list has, after the title. */
		count?: number | string;
		/** The state of the record, a pill with a word. */
		badge?: Snippet;
		/** Search and filters. They get the header's width, to decide how much of them fits. */
		lead?: Snippet<[width: number]>;
		/** Controls that are more than a button, like a column picker. They get whether the header is
		 *  short of room, and leave out what a phone does not need. */
		tools?: Snippet<[compact: boolean]>;
		/** Actions on the ticked rows of a list. */
		bulk?: Snippet;
		/** Rows are ticked, as in a mail program: only the bulk bar stands in the header. */
		selecting?: boolean;
		/** Buttons and entries of the "..." menu. Where there is no room a button goes into the menu. */
		actions?: RecordAction[];
		/** Names the "..." menu. */
		moreLabel?: string;
		/** The "no" of a confirmation question. */
		cancelLabel?: string;
		/** The page's own buttons, as the page draws them. */
		end?: Snippet;
		/** The one main button of a list, like "New order". A record has Save instead. */
		primary?: {
			label: string;
			run: () => unknown;
			choices?: { value: string; label: string }[];
			onchoose?: (value: string) => unknown;
		};
	}
	const {
		title,
		sections,
		count,
		badge,
		lead,
		tools,
		bulk,
		selecting = false,
		end,
		actions = [],
		moreLabel = '',
		cancelLabel = '',
		primary
	}: Props = $props();

	const host = getViewHost();
	const workbench = getWorkbench();
	const tabTitle = pageTitle();
	const name = $derived(title ?? tabTitle());
	const tellTitle = titleReader();
	$effect(() => {
		if (host?.embedded) tellTitle?.(name);
	});

	let width = $state(0);
	const compact = $derived(width > 0 && width < COMPACT);
	const tight = $derived(width > 0 && width < TIGHT);

	// A tab's one Save and Discard, from the forms on its page; a page that may only be read has none.
	const bar = $derived(host ? workbench.forms.of(host.tabId) : undefined);
	const waiting = $derived(actions.filter((action) => action.danger || action.menu));
	/** A menu with one harmless tool in it only hides that tool. */
	const alone = $derived(
		waiting.length === 1 && waiting[0].icon && !waiting[0].danger ? waiting[0] : undefined
	);
	const inBar = $derived(
		actions.filter(
			(action) => (action === alone || !waiting.includes(action)) && !(compact && !action.primary)
		)
	);
	const inMenu = $derived(actions.filter((action) => !inBar.includes(action)));
	// Discard goes into the menu on a phone; Save stays.
	const discard = $derived(bar && compact && bar.dirty);

	let asking = $state<RecordAction>();
	const start = (action: RecordAction) => (action.confirm ? (asking = action) : void action.run());
	function confirmed() {
		const action = asking;
		asking = undefined;
		void action?.run();
	}

	/** Cancel throws the changes away and closes the tab, like a dialog's Cancel. */
	async function cancelNow() {
		bar?.cancel();
		await tick();
		if (host) void workbench.close(host.tabId);
	}

	/** One question before changes are thrown away, when the page has the words for it. */
	function discarding() {
		if (!bar) return;
		if (!bar.keepLabel) return void cancelNow();
		asking = {
			id: 'discard',
			label: bar.cancelLabel,
			confirm: bar.unsavedLabel ?? '',
			run: () => void cancelNow()
		};
	}

	/** Save is the dialog's OK: it saves and closes the tab. */
	async function saving() {
		const failed = await bar?.save();
		if (failed) workbench.panel.notify('error', failed);
		else {
			await tick();
			if (host) void workbench.close(host.tabId);
		}
	}

	/** Apply saves and keeps the tab open, so the person can go on editing. */
	async function applying() {
		const failed = await bar?.save();
		if (failed) workbench.panel.notify('error', failed);
	}

	async function alternative() {
		const failed = await bar?.alternative?.save();
		if (failed) workbench.panel.notify('error', failed);
	}

	function keys(event: KeyboardEvent) {
		if (!bar || event.defaultPrevented || !(event.ctrlKey || event.metaKey)) return;
		if (event.key.toLowerCase() !== 's' || (host && !host.active)) return;
		event.preventDefault();
		if (bar.dirty && !bar.saving) void saving();
	}
</script>

<svelte:window onkeydown={keys} />

{#snippet button(action: RecordAction, solid: boolean)}
	{#if action.choices}
		<Menu onAction={(id) => void action.choices?.find((one) => one.id === id)?.run()}>
			<MenuTrigger data-variant="outline">
				{action.label}
				<ChevronDownIcon aria-hidden="true" class="size-3.5" />
			</MenuTrigger>
			<MenuContent>
				{#each action.choices as choice (choice.id)}
					<MenuItem value={choice.id}>{choice.label}</MenuItem>
				{/each}
			</MenuContent>
		</Menu>
	{:else if action.icon}
		<IconButton icon={action.icon} label={action.label} onclick={() => start(action)} />
	{:else}
		<Button type="button" data-variant={solid ? 'solid' : 'outline'} onclick={() => start(action)}>
			{action.label}
		</Button>
	{/if}
{/snippet}

<!-- The top of every tab. One row at one height that never wraps and never moves when something opens
     beside it; what has no room goes into the "..." menu. The line under it is the tab's. -->
<header
	class="miral-tabheader miral-toolbar flex h-(--miral-bar) shrink-0 flex-nowrap items-center gap-x-3 overflow-x-clip border-b border-border bg-surface px-4 md:px-(--miral-pad)"
	bind:clientWidth={width}
>
	{#if sections}
		<h1 class="sr-only">{name}</h1>
		<div class="-ms-3 h-full min-w-0 shrink overflow-hidden">{@render sections()}</div>
	{:else if !selecting}
		<div class="flex min-w-0 shrink flex-wrap items-center gap-x-3 gap-y-0 leading-none">
			{#if !host?.embedded}
				<h1
					class="m-0 flex max-w-full min-w-0 shrink items-baseline gap-1.5 text-base font-semibold"
				>
					<span class="truncate">{name}</span>
					{#if count !== undefined}
						<span class="shrink-0 font-normal text-muted-foreground tabular-nums">({count})</span>
					{/if}
				</h1>
			{/if}
			{@render badge?.()}
		</div>
	{/if}
	{#if bar?.dirty && !selecting}
		<span
			class="size-2 shrink-0 rounded-full bg-warning"
			role="img"
			aria-label={bar.unsavedLabel}
			title={bar.unsavedLabel}
		></span>
	{/if}
	{#if lead && !selecting}
		<ToolsFold>{@render lead(width)}</ToolsFold>
	{/if}
	{#if end && compact && !selecting}
		<ToolsFold buttons>{@render end()}</ToolsFold>
	{/if}
	{#if bulk}
		<!-- Ticked rows: the bar takes what is left of the row and folds what does not fit. -->
		<div class="flex min-w-0 flex-1 items-center empty:hidden">{@render bulk()}</div>
	{/if}
	{#if !selecting}
		<div class="ms-auto flex shrink-0 items-center gap-2">
			{@render tools?.(compact)}
			{#if end && !compact}{@render end()}{/if}
			{#each inBar as action (action.id)}
				{@render button(action, !!action.primary && !bar)}
			{/each}
			{#if inMenu.length > 0 || discard || (compact && (bar?.alternative || (bar?.applyLabel && bar.dirty)))}
				<Menu
					onAction={(id) => {
						if (id === 'discard') discarding();
						else if (id === 'apply') void applying();
						else if (id === 'alternative') void alternative();
						else {
							const action = inMenu.find((one) => one.id === id);
							if (action) start(action);
						}
					}}
				>
					<MenuTrigger class="miral-iconbutton" aria-label={moreLabel} title={moreLabel}>
						<EllipsisIcon aria-hidden="true" />
					</MenuTrigger>
					<MenuContent>
						{#if compact && bar?.applyLabel && bar?.dirty}
							<MenuItem value="apply" disabled={bar?.saving}>{bar?.applyLabel}</MenuItem>
						{/if}
						{#if compact && bar?.alternative}
							<MenuItem value="alternative" disabled={!bar?.dirty || bar?.saving}>
								{bar?.alternative?.label}
							</MenuItem>
						{/if}
						{#if discard && bar}<MenuItem value="discard">{bar?.cancelLabel}</MenuItem>{/if}
						{#each inMenu as action (action.id)}
							<MenuItem value={action.id} class={action.danger ? 'text-danger' : undefined}>
								{action.label}
							</MenuItem>
						{/each}
					</MenuContent>
				</Menu>
			{/if}
			{#if bar}
				{#if !discard}
					<Button
						type="button"
						data-variant="ghost"
						disabled={bar?.saving || !bar?.dirty}
						onclick={discarding}
					>
						{bar?.cancelLabel}
					</Button>
				{/if}
				{#if bar?.alternative && !compact}
					<Button
						type="button"
						data-variant="outline"
						disabled={!bar?.dirty || bar?.saving}
						onclick={alternative}
					>
						{bar?.alternative?.label}
					</Button>
				{/if}
				{#if bar?.applyLabel && !compact}
					<Button
						type="button"
						data-variant="outline"
						disabled={!bar?.dirty || bar?.saving}
						onclick={applying}
					>
						{bar?.applyLabel}
					</Button>
				{/if}
				<Button
					type="button"
					data-variant="solid"
					disabled={!bar?.dirty || bar?.saving}
					onclick={saving}
				>
					{bar?.saveLabel}
				</Button>
			{:else if primary?.choices?.length}
				<Menu onAction={(value) => primary.onchoose?.(value)}>
					<MenuTrigger data-variant="solid" aria-label={primary.label}>
						{#if tight}<PlusIcon aria-hidden="true" class="size-4" />{:else}{primary.label}{/if}
						<ChevronDownIcon aria-hidden="true" class="size-3.5" />
					</MenuTrigger>
					<MenuContent>
						{#each primary.choices as choice (choice.value)}
							<MenuItem value={choice.value}>{choice.label}</MenuItem>
						{/each}
					</MenuContent>
				</Menu>
			{:else if primary}
				<Button
					type="button"
					data-variant="solid"
					aria-label={primary.label}
					title={tight ? primary.label : undefined}
					onclick={primary.run}
				>
					{#if tight}<PlusIcon aria-hidden="true" class="size-4" />{:else}{primary.label}{/if}
				</Button>
			{/if}
		</div>
	{/if}
</header>

<AlertDialog open={!!asking} onOpenChange={(open) => !open && (asking = undefined)}>
	<AlertDialogBackdrop />
	<AlertDialogContent>
		<div data-slot="stack" class="grid gap-2">
			<AlertDialogTitle>{asking?.label}</AlertDialogTitle>
			<AlertDialogDescription>{asking?.confirm}</AlertDialogDescription>
		</div>
		<div data-slot="row">
			<AlertDialogClose>{asking?.id === 'discard' ? bar?.keepLabel : cancelLabel}</AlertDialogClose>
			<AlertDialogClose
				data-variant={asking?.danger ? 'destructive' : 'solid'}
				data-agent-confirm={asking?.confirm}
				onclick={confirmed}
			>
				{asking?.label}
			</AlertDialogClose>
		</div>
	</AlertDialogContent>
</AlertDialog>
