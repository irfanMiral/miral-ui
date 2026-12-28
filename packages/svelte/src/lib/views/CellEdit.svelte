<script lang="ts">
	import { showCell, stepOf, type CellStep } from './cell-steps';

	interface Props {
		value: string;
		label: string;
		numeric?: boolean;
		/** Enter keeps the value even if nobody changed it. */
		proposed?: boolean;
		/** Takes the text, or nothing when it was given up. Says no to a text that cannot be kept.
		 *  Without a `step` the field was left behind. */
		done: (text: string | undefined, step?: CellStep) => boolean;
		/** Tab goes on to what follows the table. */
		leaves: (step: CellStep) => boolean;
	}
	const { value, label, numeric = false, proposed = false, done, leaves }: Props = $props();

	let refused = $state(false);
	let closed = false;
	function finish(text?: string, step?: CellStep) {
		// Taking the field away also blurs it.
		if (closed) return;
		closed = true;
		const same = text === value && !(proposed && step === 'below');
		if (done(same ? undefined : text, step)) return;
		closed = false;
		refused = true;
		// Left behind, the field cannot stay open: it gives the text up.
		if (step === undefined) finish();
	}

	function start(input: HTMLInputElement) {
		input.value = value;
		input.focus({ preventScroll: true });
		input.select();
		showCell(input);
	}

	function keys(event: KeyboardEvent) {
		const step = stepOf(event);
		if (!step) return;
		event.stopPropagation();
		// Leaving by the browser's own Tab keeps the text, as any other way of leaving does.
		if (step !== 'cancel' && leaves(step)) return;
		event.preventDefault();
		if (step === 'cancel') finish(undefined, 'row');
		else finish((event.currentTarget as HTMLInputElement).value, step);
	}
</script>

<input
	class="miral-cell-edit"
	aria-label={label}
	aria-invalid={refused || undefined}
	autocomplete="off"
	inputmode={numeric ? 'decimal' : undefined}
	{@attach start}
	onkeydown={keys}
	oninput={() => (refused = false)}
	onblur={(event) => finish(event.currentTarget.value)}
/>
