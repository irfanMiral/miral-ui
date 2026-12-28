<script lang="ts">
	import { Avatar as Root, AvatarFallback, AvatarImage } from '@ui-sdk/svelte/avatar';

	interface Props {
		/** The person's name. It is the image's alt text and gives the initials. */
		name: string;
		src?: string;
		/** `lg` is for the person's own page. */
		size?: 'md' | 'lg';
		class?: string;
	}

	const { name, src, size = 'md', class: className }: Props = $props();

	const initials = $derived(
		name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((part) => part[0])
			.join('')
			.toUpperCase()
	);
</script>

<Root class={[size === 'lg' && 'size-20! text-xl!', className]}>
	{#if src}<AvatarImage {src} alt={name} />{/if}
	<AvatarFallback>
		<span aria-hidden="true">{initials}</span>
		<span data-slot="visually-hidden">{name}</span>
	</AvatarFallback>
</Root>
