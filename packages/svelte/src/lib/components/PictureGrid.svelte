<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Picture {
		id: string;
		/** Without an address the tile shows `text` instead, like the state of an upload. */
		src?: string | null;
		alt: string;
		text?: string;
		/** A word on the picture, like "Cover". */
		badge?: string;
	}

	interface Props {
		items: Picture[];
		label?: string;
		/** Buttons under a picture. */
		actions?: Snippet<[Picture, number]>;
		/** Makes every picture a button that is named by its `alt`. */
		onpick?: (id: string) => void;
		/** The picture that is taken now. */
		chosen?: string;
	}

	const { items, label, actions, onpick, chosen }: Props = $props();
	/** The pictures that could not be loaded: they show the letters of their name, as the list does. */
	let broken = $state(new Set<string>());
	const letters = (name: string) =>
		name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((part) => part[0])
			.join('')
			.toUpperCase();
	const tile = (id: string) =>
		(broken.has(id) ? 'h-20 ' : 'aspect-square ') +
		'relative flex items-center justify-center overflow-hidden rounded-ui bg-muted';
</script>

{#snippet inside(item: Picture)}
	{#if item.src && broken.has(item.id)}
		<span
			role="img"
			aria-label={item.alt}
			class="flex size-16 items-center justify-center rounded-full bg-surface text-base font-medium text-muted-foreground"
		>
			<span aria-hidden="true">{letters(item.alt)}</span>
		</span>
	{:else if item.src}
		<img
			onerror={() => (broken = new Set([...broken, item.id]))}
			src={item.src}
			alt={onpick ? '' : item.alt}
			loading="lazy"
			class={onpick ? 'size-full object-contain' : 'size-full object-cover'}
		/>
	{:else}
		<span class="px-2 text-center text-xs text-muted-foreground">{item.text}</span>
	{/if}
	{#if item.badge}
		<span
			class="absolute start-1 top-1 rounded-[max(0px,calc(var(--miral-radius)-var(--miral-space)))] bg-surface px-1.5 py-0.5 text-xs font-medium"
		>
			{item.badge}
		</span>
	{/if}
{/snippet}

<ul
	aria-label={label}
	class="m-0 grid list-none [grid-template-columns:repeat(auto-fill,minmax(8rem,1fr))] gap-3 p-0"
>
	{#each items as item, index (item.id)}
		<li class="flex min-w-0 flex-col gap-2">
			{#if onpick}
				<button
					type="button"
					aria-label={item.alt}
					aria-pressed={item.id === chosen}
					title={item.alt}
					onclick={() => onpick(item.id)}
					class={[
						tile(item.id),
						'cursor-pointer border-0 p-0 outline-offset-2 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-ring',
						item.id === chosen && 'outline-2 outline-ring'
					]}
				>
					{@render inside(item)}
				</button>
				<span class="truncate text-xs text-muted-foreground" aria-hidden="true">{item.alt}</span>
			{:else}
				<div class={tile(item.id)}>{@render inside(item)}</div>
			{/if}
			{#if actions}<div class="flex flex-wrap gap-1">{@render actions(item, index)}</div>{/if}
		</li>
	{/each}
</ul>
