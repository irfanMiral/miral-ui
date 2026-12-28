<script lang="ts">
	import Input from '../controls/Input.svelte';
	import { searchHub, type HubArea } from '../utils/hub-search';
	import PageView from './PageView.svelte';

	interface Props {
		title: string;
		areas: HubArea[];
		searchLabel: string;
		/** Said when a search finds nothing. */
		empty: string;
	}
	const { title, areas, searchLabel, empty }: Props = $props();

	let search = $state('');
	const shown = $derived(searchHub(areas, search));
</script>

<!-- The front page of a part of the app with many pages, like its settings: every area with the pages
     in it, and one search over all of them. -->
<PageView {title}>
	{#snippet tools()}
		<div class="w-full max-w-md">
			<Input type="search" bind:value={search} aria-label={searchLabel} placeholder={searchLabel} />
		</div>
	{/snippet}
	{#if shown.length === 0}
		<p role="status" class="m-0 text-muted-foreground">{empty}</p>
	{/if}
	<div class="grid [grid-template-columns:repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-4">
		{#each shown as area (area.id)}
			<section
				aria-label={area.label}
				class="flex min-w-0 flex-col gap-3 rounded-ui border border-border bg-surface p-4"
			>
				<header class="flex items-start gap-3">
					<span
						class="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground"
					>
						<area.icon class="size-4.5" aria-hidden="true" />
					</span>
					<div class="min-w-0">
						<h2 class="m-0 text-base font-semibold">{area.label}</h2>
						{#if area.hint}<p class="m-0 text-muted-foreground">{area.hint}</p>{/if}
					</div>
				</header>
				<ul class="m-0 -mx-2 flex list-none flex-col p-0">
					{#each area.hits as hit (hit.href)}
						<li>
							<a
								href={hit.href}
								class="flex min-h-7 flex-wrap items-center gap-x-2 rounded-md px-2 py-1 text-foreground no-underline hover:bg-hover"
							>
								{hit.label}
								{#if hit.word}<span class="text-muted-foreground">{hit.word}</span>{/if}
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
</PageView>
