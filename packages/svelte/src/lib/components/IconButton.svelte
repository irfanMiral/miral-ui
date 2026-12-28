<script lang="ts">
	import CheckIcon from '@lucide/svelte/icons/check';
	import { onDestroy, type Component } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLButtonAttributes, 'children' | 'aria-label'> {
		icon: Component<{ class?: string; 'aria-hidden'?: 'true' }>;
		/** Says what the button does, to screen readers and in its tooltip. */
		label: string;
		/** Added to the tooltip, like `Ctrl+B`. */
		shortcut?: string;
		/** xs inside another control. */
		size?: 'xs' | 'md';
		/** Given for a button that switches something on and off. */
		pressed?: boolean;
		/** Turns the icon while what it started runs. */
		busy?: boolean;
		/** What a press starts, instead of `onclick`. The icon makes at least one whole turn, however fast
		 *  the answer is, and then shows a tick; not when it says false or fails. */
		run?: () => Promise<boolean | void>;
	}

	const {
		icon: Icon,
		label,
		shortcut,
		size = 'md',
		pressed,
		busy = false,
		run,
		onclick,
		class: extra,
		...rest
	}: Props = $props();

	// Turns only when it takes long enough to notice, and stops after a whole turn: an icon that jumps
	// back halfway looks broken.
	let turning = $state(false);
	$effect(() => {
		if (!busy) return;
		const wait = setTimeout(() => (turning = true), 200);
		return () => clearTimeout(wait);
	});
	let running = $state(false);
	let worked = false;
	let done = $state(false);
	let tick: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(tick));

	const turned = () => {
		if (busy || running) return;
		turning = false;
		if (!worked) return;
		worked = false;
		done = true;
		tick = setTimeout(() => (done = false), 1200);
	};
	async function press() {
		if (!run || running) return;
		clearTimeout(tick);
		done = worked = false;
		running = turning = true;
		try {
			worked = (await run()) !== false;
		} catch {
			// Whoever started it says what went wrong; here only the tick stays away.
		} finally {
			running = false;
		}
	}
</script>

<!-- A menu or popover trigger that shows only an icon takes the class `miral-iconbutton` itself. -->
<button
	type="button"
	aria-label={label}
	title={shortcut ? `${label} (${shortcut})` : label}
	aria-pressed={pressed}
	aria-busy={busy || running || undefined}
	onanimationiteration={turned}
	data-size={size}
	class={['miral-iconbutton', extra]}
	{...rest}
	onclick={run ? press : onclick}
>
	{#if done}
		<CheckIcon class="miral-done" aria-hidden="true" />
	{:else}
		<Icon class={turning ? 'miral-turning' : undefined} aria-hidden="true" />
	{/if}
</button>
