<script lang="ts">
	import { PanelRightIcon } from '@lucide/svelte';
	import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/svelte/tabs';
	import type { Snippet } from 'svelte';
	import Facts from './Facts.svelte';
	import Message from '../components/Message.svelte';
	import IconButton from '../components/IconButton.svelte';
	import { getWorkbench } from '../kernel/workbench.svelte';
	import { getViewHost } from '../kernel/view-host';
	import { setHeaded } from './page-head';
	import { setHeadSlot } from './head-tools.svelte';
	import TabHeader from './TabHeader.svelte';
	import type { RecordAction, RecordFact } from './types';

	interface Props {
		title: string;
		/** The state of the record: a pill with a word. */
		badge?: Snippet;
		/** What there is to know at a glance: the first card of the page, or the top of `aside`. Empty
		 *  values are left out. */
		facts?: RecordFact[];
		/** The edit form, usually a FormView. */
		children?: Snippet;
		/** State changes. They stand in the header; the ones that are hard to take back (`danger`) wait in
		 *  the "..." menu, which `actionsLabel` names. Save and Discard are never among them: the header
		 *  shows those for the forms on the page. */
		actions?: RecordAction[];
		actionsLabel?: string;
		/** The "no" of a confirmation question. */
		cancelLabel?: string;
		/** Sections shown one at a time under the header. Without them `children` is the page. */
		/** `part` hides a tab where the window does not show it, `filled` brings it back for a record that holds data there. */
		tabs?: {
			id: string;
			label: string;
			content: Snippet;
			disabled?: boolean;
			part?: string;
			filled?: boolean;
		}[];
		tabsLabel?: string;
		/** Stays at the bottom edge while `children` scroll over it, both in one column: the box to
		 *  answer in, under a conversation. People who may only read do not see it. */
		foot?: Snippet;
		/** What people need or set while they work on the record, like the order a ticket is about and who
		 *  takes care of it. Fields go here, never into the header. It stands
		 *  beside `children`; where there is no room for both, a button in the header swaps them. For a
		 *  record with a `foot`. */
		aside?: Snippet;
		/** Names that button. */
		asideLabel?: string;
		/** Words of a banner for a record that was removed, or that the person may no longer read. Setting it
		 *  locks the page and takes the actions away. */
		gone?: string;
	}

	const {
		title,
		badge,
		facts = [],
		children,
		actions: all = [],
		actionsLabel,
		cancelLabel = '',
		tabs: allTabs = [],
		tabsLabel = '',
		foot,
		aside,
		asideLabel = '',
		gone
	}: Props = $props();
	setHeaded();
	const headSlot = setHeadSlot();
	let swapped = $state(false);

	let tab = $state('');
	$effect(() => {
		if (tabs.length > 0 && !tabs.some((item) => item.id === tab)) tab = tabs[0].id;
	});

	const workbench = getWorkbench();
	const tabs = $derived(allTabs.filter((item) => workbench.has(item.part) || item.filled));
	const viewHost = getViewHost();
	// In a window tab the tab names the record and shows its state, so the head holds the parts
	// instead, where there is room for them beside the buttons.
	const marked = $derived(Boolean(viewHost && !viewHost.embedded));
	let width = $state(0);
	const merged = $derived(marked && tabs.length > 0 && width >= 720);
	$effect(() => {
		const id = viewHost?.tabId;
		if (!marked || !id || !badge) return;
		workbench.tabs.marks.set(id, badge);
		return () => workbench.tabs.marks.delete(id);
	});
	// Everything on a record page of a module the person may only read is locked: fields, buttons,
	// uploads and grids, in the page's own sections too, not only in its main form.
	const locked = $derived(!!gone || (viewHost ? !workbench.mayWrite(viewHost.tabId) : false));
	// State changes need the module's write permission; people who may only read do not see them.
	const actions = $derived(locked ? [] : all);
</script>

{#snippet swap()}
	{#if aside}
		<span class="contents @4xl:hidden">
			<IconButton
				icon={PanelRightIcon}
				label={asideLabel}
				pressed={swapped}
				onclick={() => (swapped = !swapped)}
			/>
		</span>
	{/if}
{/snippet}

{#snippet headTools()}
	{@render headSlot.content?.()}
	{@render swap()}
{/snippet}

{#snippet sections()}
	<TabsList aria-label={tabsLabel} class="miral-recordtabs">
		{#each tabs as item (item.id)}
			<TabsTab value={item.id} disabled={item.disabled}>{item.label}</TabsTab>
		{/each}
	</TabsList>
{/snippet}

{#snippet head()}
	<TabHeader
		{title}
		sections={merged ? sections : undefined}
		badge={marked ? undefined : badge}
		{actions}
		tools={aside || headSlot.content ? headTools : undefined}
		moreLabel={actionsLabel}
		{cancelLabel}
	/>
{/snippet}

<div
	bind:clientWidth={width}
	class="miral-record @container -m-4 flex h-[calc(100%+2rem)] flex-col md:-m-(--miral-pad) md:h-[calc(100%+2*var(--miral-pad))]"
>
	<!-- The header, and under it the tabs of the record; what scrolls starts under them. -->
	<Message tone="info" text={gone} />
	{#if tabs.length > 0}
		<Tabs bind:value={tab} class="flex min-h-0 flex-1 flex-col">
			<div class="miral-recordhead shrink-0 border-b border-border bg-surface">
				{@render head()}
				{#if !merged}
					<div class="px-4 md:px-(--miral-pad)">{@render sections()}</div>
				{/if}
			</div>
			{#each tabs as item, index (item.id)}
				<TabsPanel value={item.id} class="miral-scroll p-4 md:p-(--miral-pad)">
					<div class="flex min-w-0 flex-col gap-5">
						{#if index === 0}<Facts {facts} />{/if}
						<fieldset disabled={locked} class="contents">{@render item.content()}</fieldset>
					</div>
				</TabsPanel>
			{/each}
		</Tabs>
	{:else if foot || aside}
		{@render head()}
		<div class="min-h-0 flex-1">
			<div
				class="flex h-full @max-4xl:flex-col @4xl:grid @4xl:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]"
			>
				<div class={['flex min-w-0 flex-1 flex-col', swapped && '@max-4xl:hidden']}>
					<div class="miral-scroll">
						<div class="mx-auto flex w-full flex-col gap-5 p-4 md:p-(--miral-pad)">
							{#if !aside}<Facts {facts} />{/if}
							{@render children?.()}
						</div>
					</div>
					{#if foot && !locked}
						<div class="border-t border-border bg-surface">
							<div class="mx-auto w-full px-4 py-3 md:px-(--miral-pad)">
								{@render foot()}
							</div>
						</div>
					{/if}
				</div>
				{#if aside}
					<aside
						aria-label={asideLabel}
						class={[
							'miral-recordaside overflow-y-auto border-border bg-surface p-4 md:p-(--miral-pad) @max-4xl:w-full @4xl:border-s',
							!swapped && '@max-4xl:hidden'
						]}
					>
						<fieldset disabled={locked} class="flex min-w-0 flex-col gap-5">
							<Facts {facts} />
							{@render aside()}
						</fieldset>
					</aside>
				{/if}
			</div>
		</div>
	{:else}
		{@render head()}
		<div class="miral-scroll p-4 md:p-(--miral-pad)">
			<!-- On a wide screen the form and the sections after it sit side by side. -->
			<div
				class="grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,28rem),1fr))] items-start gap-x-10 gap-y-6 [&>[role=alert]]:col-span-full"
			>
				<Facts {facts} class="col-span-full" />
				<fieldset disabled={locked} class="contents">{@render children?.()}</fieldset>
			</div>
		</div>
	{/if}
</div>
