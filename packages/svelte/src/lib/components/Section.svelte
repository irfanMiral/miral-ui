<script lang="ts">
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		/** One line under the heading that says what the section is for. */
		hint?: string;
		/** Buttons at the end of the heading row. */
		actions?: Snippet;
		/** Starts closed, the heading opens it: for what is read seldom. */
		folded?: boolean;
		class?: string;
		children?: Snippet;
	}

	const { title, hint, actions, folded = false, class: className, children }: Props = $props();
</script>

<!-- A headed block of a page. How it looks is decided here and in the stylesheet, never by the page. -->
{#if folded}
	<details class={['miral-card group min-w-0', className]}>
		<summary class="flex cursor-pointer list-none items-center gap-2">
			<ChevronRightIcon
				class="size-4 shrink-0 group-open:rotate-90 rtl:-scale-x-100"
				aria-hidden="true"
			/>
			<h2 class="m-0 text-base font-semibold">{title}</h2>
		</summary>
		<div class="mt-3 flex min-w-0 flex-col gap-3">{@render children?.()}</div>
	</details>
{:else}
	<section aria-label={title} class={['miral-card flex min-w-0 flex-col gap-3', className]}>
		<header class="flex items-center justify-between gap-3">
			<div class="min-w-0">
				<h2 class="m-0 text-base font-semibold">{title}</h2>
				{#if hint}<p class="m-0 text-muted-foreground">{hint}</p>{/if}
			</div>
			{#if actions}<div class="flex shrink-0 items-center gap-2">{@render actions()}</div>{/if}
		</header>
		{@render children?.()}
	</section>
{/if}
