<script lang="ts" generics="T extends { id: string }">
	import { tick } from 'svelte';
	import DatePicker from '../controls/DatePicker.svelte';
	import Lookup from '../controls/Lookup.svelte';
	import type { LookupOption } from '../controls/lookup-types';
	import Select from '../controls/Select.svelte';
	import { showCell, stepOf, type CellStep } from './cell-steps';
	import type { CellEditor } from './types';

	interface Props {
		row: T;
		how: Extract<CellEditor<T>, { kind: 'choice' | 'date' | 'lookup' }>;
		value: string;
		label: string;
		/** Opens the list or the calendar at once. */
		pressed?: boolean;
		/** As in `CellEdit`. */
		done: (text: string | undefined, step?: CellStep, option?: LookupOption) => boolean;
		leaves: (step: CellStep) => boolean;
	}
	const { row, how, value, label, pressed = false, done, leaves }: Props = $props();

	let box: HTMLElement;
	let closed = false;
	/** What stands in the field, and is kept when it is left. */
	let text = $derived(value);
	let picked: LookupOption | undefined;
	/** The key press that is on its way through the control. */
	let entering = false;
	/** Something was typed that is no pick yet. */
	let searching = false;

	const items = $derived(
		how.kind !== 'choice' ? [] : typeof how.items === 'function' ? how.items(row) : how.items
	);
	const source = $derived(
		how.kind !== 'lookup'
			? undefined
			: typeof how.source === 'function'
				? how.source(row)
				: how.source
	);

	const extra = $derived(
		how.kind !== 'lookup' ? undefined : typeof how.extra === 'function' ? how.extra(row) : how.extra
	);

	const field = () => box.querySelector<HTMLElement>('input:not([aria-hidden]), button');
	const isShown = () => !!box.querySelector('[aria-expanded="true"]');

	function finish(next?: string, step?: CellStep, option?: LookupOption) {
		if (closed) return;
		closed = true;
		const same = next === value && !(step === 'below' && how.proposed?.(row));
		if (done(same ? undefined : next, step, option)) return;
		closed = false;
		text = value;
		if (step === undefined) finish();
	}

	/** Keeps a pick at once. One made by the keyboard goes on to the next row. */
	async function pick(next: string, option?: LookupOption) {
		const step = entering ? 'below' : 'row';
		picked = option;
		searching = false;
		// The control closes its list first.
		await tick();
		finish(next, step, option);
	}

	function start(element: HTMLElement) {
		box = element;
		void tick().then(() => {
			const input = field();
			input?.focus({ preventScroll: true });
			if (input instanceof HTMLInputElement) input.select();
			showCell(element);
			if (!pressed) return;
			if (how.kind === 'date') box.querySelector<HTMLElement>('button')?.click();
			else input?.click();
		});
	}

	let wasShown = false;
	/** The list has an entry of the source under the keyboard. */
	let marked = false;
	function before(event: KeyboardEvent) {
		wasShown = isShown();
		const active = field()?.getAttribute('aria-activedescendant');
		marked = wasShown && !!active && !document.getElementById(active)?.hasAttribute('data-extra');
		entering = event.key === 'Enter';
	}

	function keys(event: KeyboardEvent) {
		const step = stepOf(event);
		if (!step) return;
		event.stopPropagation();
		if (step === 'cancel') {
			event.preventDefault();
			return finish(undefined, 'row');
		}
		if (step === 'below') {
			// A closed choice opens with it, and a calendar takes the day.
			if (how.kind === 'choice' || (how.kind === 'date' && wasShown)) return;
			event.preventDefault();
			// Words that nothing was picked for are not an answer. The entry that is kept already is
			// one, though the list has no change to tell of.
			if (searching) {
				if (marked) finish(undefined, 'below');
				return;
			}
		} else {
			if (leaves(step)) return;
			event.preventDefault();
		}
		// A date that was typed is read when its field is left.
		if (how.kind === 'date') {
			closed = true;
			(document.activeElement as HTMLElement | null)?.blur();
			closed = false;
		}
		finish(text, step, picked);
	}

	function typing(event: Event) {
		searching = how.kind === 'lookup' && (event.target as HTMLInputElement).value.trim() !== '';
	}

	function left(event: FocusEvent) {
		if (box.contains(event.relatedTarget as Node | null) || isShown()) return;
		finish(text, undefined, picked);
	}
</script>

<!-- The control inside is what people use; its events are only watched here. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="miral-cell-pick"
	{@attach start}
	onkeydowncapture={before}
	onkeyupcapture={() => (entering = false)}
	onkeydown={keys}
	onfocusout={left}
	oninputcapture={typing}
>
	{#if how.kind === 'choice'}
		<Select
			{items}
			value={text}
			clearLabel={how.clearLabel}
			aria-label={label}
			onValueChange={(next) =>
				pick(
					next,
					items.find((item) => item.value === next)
				)}
		/>
	{:else if how.kind === 'date'}
		<DatePicker
			value={text}
			labels={how.labels}
			min={how.min}
			max={how.max}
			aria-label={label}
			onValueChange={(next) => {
				text = next;
				if (!closed && isShown()) void pick(next);
			}}
		/>
	{:else if source}
		<Lookup
			{source}
			value={text}
			placeholder={how.placeholder}
			aria-label={label}
			extra={extra
				? {
						label: extra.label,
						onpick: async (typed) => {
							const { run } = extra;
							searching = true;
							await tick();
							finish(undefined, 'row');
							await tick();
							run(row, typed);
						}
					}
				: undefined}
			onValueChange={(next, option) => {
				text = next;
				picked = option;
				// An emptied field may be on its way to another text.
				if (option) void pick(next, option);
			}}
		/>
	{/if}
</div>
