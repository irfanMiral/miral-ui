<!--
	@component
	Says why there is nothing here and what to do about it: a page that does not exist, one the person
	may not open, an app that is being repaired.
-->
<script lang="ts">
	import type { Component, Snippet } from 'svelte';

	interface Props {
		title: string;
		/** What happened and what to do now, in the words of the person reading. */
		text: string;
		icon?: Component<{ class?: string; 'aria-hidden'?: 'true' }>;
		/** For the people who help, such as `404` or an error number. */
		code?: string;
		/** Buttons: the most useful one first. */
		actions?: Snippet;
	}
	const { title, text, icon: Icon, code, actions }: Props = $props();
</script>

<section class="miral-card m-auto flex w-full max-w-sm flex-col items-center gap-3 text-center">
	{#if Icon}<Icon class="size-8 text-muted-foreground" aria-hidden="true" />{/if}
	<h1 class="text-(length:--miral-text-lg) font-semibold">{title}</h1>
	<p class="text-muted-foreground">{text}</p>
	{#if actions}<div class="flex flex-wrap justify-center gap-2 pt-1">{@render actions()}</div>{/if}
	{#if code}<p class="text-xs text-muted-foreground">{code}</p>{/if}
</section>
