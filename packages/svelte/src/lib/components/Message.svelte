<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** What to say. Empty shows nothing, so a page can pass its error as it is. */
		text?: string | null;
		tone?: 'danger' | 'success' | 'info';
		/** More than plain words, such as a link. */
		children?: Snippet;
	}

	const { text, tone = 'danger', children }: Props = $props();

	const tones = {
		danger: 'bg-danger/10 text-danger',
		success: 'bg-success/15',
		info: 'bg-foreground/5'
	};
</script>

<!-- A message on the page itself. Something that just happened is a toast. -->
{#if text || children}
	<div
		role={tone === 'danger' ? 'alert' : 'status'}
		class={['miral-message col-span-full', tones[tone]]}
	>
		{text}{@render children?.()}
	</div>
{/if}
