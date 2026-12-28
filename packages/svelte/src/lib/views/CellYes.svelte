<script lang="ts">
	import Switch from '../controls/Switch.svelte';
	import { showCell, stepOf, type CellStep } from './cell-steps';

	interface Props {
		checked: boolean;
		label: string;
		/** The keyboard stands on this cell. */
		active: boolean;
		onchange: (on: boolean) => void;
		onfocus: () => void;
		done: (step?: CellStep) => void;
		leaves: (step: CellStep) => boolean;
	}
	const { checked, label, active, onchange, onfocus, done, leaves }: Props = $props();

	let box: HTMLElement;
	const input = () => box.querySelector('button');
	$effect(() => {
		if (!active || document.activeElement === input()) return;
		input()?.focus({ preventScroll: true });
		showCell(box);
	});

	function onkeydown(event: KeyboardEvent) {
		const step = stepOf(event);
		if (!step) return;
		event.stopPropagation();
		if (step !== 'cancel' && leaves(step)) return;
		event.preventDefault();
		done(step === 'cancel' ? 'row' : step);
	}
</script>

<span class="miral-cell-yes" bind:this={box}>
	<Switch
		aria-label={label}
		{checked}
		tabindex={-1}
		onCheckedChange={onchange}
		{onfocus}
		{onkeydown}
		onblur={() => active && done()}
	/>
</span>
