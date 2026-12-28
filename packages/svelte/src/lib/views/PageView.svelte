<script lang="ts">
	import type { Snippet } from 'svelte';
	import Facts from './Facts.svelte';
	import { setHeaded } from './page-head';
	import TabHeader from './TabHeader.svelte';
	import type { RecordFact } from './types';

	interface Props {
		title: string;
		/** Status chip next to the title. */
		badge?: Snippet;
		/** What there is to know at a glance: the first card of the page. */
		facts?: RecordFact[];
		/** The page's own buttons, at the end of the header. */
		actions?: Snippet;
		/** What decides which figures or fields the page shows: a period, a shop, a currency. It stands in
		 *  the header, where a list has its filters. */
		tools?: Snippet;
		/** The page is one list: it takes the room under the head, and only its rows scroll. */
		list?: boolean;
		children: Snippet;
	}

	const { title, badge, facts = [], actions, tools, list = false, children }: Props = $props();
	setHeaded();
</script>

{#snippet lead()}{@render tools?.()}{/snippet}

{#snippet body()}
	<div class={['flex min-h-0 flex-1 flex-col', !list && 'max-md:block max-md:overflow-y-auto']}>
		{#if list}
			<div
				class="flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-hidden p-4 md:p-(--miral-pad)"
			>
				<Facts {facts} />
				{@render children()}
			</div>
		{:else}
			<div class="miral-scroll">
				<div class="flex min-w-0 flex-col gap-4 p-4 md:p-(--miral-pad)">
					<Facts {facts} />
					{@render children()}
				</div>
			</div>
		{/if}
	</div>
{/snippet}

<!-- A page that is neither a list nor a record (a report, a settings page, a wizard). Its header is
     the one of every tab; what scrolls starts under it. Parts of a page are entries of the explorer. -->
<div
	class={[
		'miral-record -m-4 flex h-[calc(100%+2rem)] flex-col md:-m-(--miral-pad) md:h-[calc(100%+2*var(--miral-pad))]',
		list && 'bg-surface'
	]}
>
	<TabHeader {title} {badge} lead={tools ? lead : undefined} end={actions} />
	{@render body()}
</div>
