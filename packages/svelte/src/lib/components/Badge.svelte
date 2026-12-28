<script lang="ts">
	import type { Snippet } from 'svelte';

	type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

	interface Props {
		tone?: Tone;
		class?: string;
		children: Snippet;
	}

	const { tone = 'neutral', class: className, children }: Props = $props();

	const tones: Record<Tone, string> = {
		neutral: 'bg-muted text-muted-foreground',
		primary: 'bg-primary/15 text-primary',
		success: 'bg-success/15 text-success',
		warning: 'bg-warning/20 text-foreground',
		danger: 'bg-danger/15 text-danger'
	};
</script>

<span
	class={[
		'inline-flex items-center rounded-full px-[calc(var(--miral-space,0.25rem)*2.5)] py-[calc(var(--miral-space,0.25rem)*0.5)] text-[length:calc(var(--miral-font-size,0.875rem)-0.125rem)] font-medium whitespace-nowrap',
		tones[tone],
		className
	]}
>
	{@render children()}
</span>
