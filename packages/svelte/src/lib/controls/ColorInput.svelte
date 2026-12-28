<script lang="ts">
	import Input from './Input.svelte';

	interface Props {
		/** `#rrggbb`, or empty for none. */
		value?: string;
		/** Names the button that opens the colours, like "Pick a colour". */
		pickLabel: string;
		/** Said in the empty field. */
		placeholder?: string;
		disabled?: boolean;
		onValueChange?: (value: string) => void;
	}

	let { value = $bindable(''), pickLabel, placeholder, disabled, onValueChange }: Props = $props();

	const whole = $derived(/^#[0-9a-f]{6}$/i.test(value));

	function take(next: string) {
		value = next;
		onValueChange?.(next);
	}
	/** A colour copied without its #, or in three digits, is one too. */
	function typed(text: string) {
		const digits = text.trim().replace(/^#/, '').toLowerCase();
		if (/^[0-9a-f]{3}$/.test(digits)) take(`#${digits.replace(/./g, '$&$&')}`);
		else take(digits ? `#${digits}` : '');
	}
</script>

<!-- A colour, picked or typed. -->
<div class="flex items-stretch gap-2">
	<input
		type="color"
		aria-label={pickLabel}
		{disabled}
		value={whole ? value : '#808080'}
		oninput={(event) => take(event.currentTarget.value)}
		class={[
			'h-auto w-12 shrink-0 cursor-pointer rounded-md border border-(--miral-control-border) bg-surface p-1',
			!whole && 'opacity-50'
		]}
	/>
	<Input
		{value}
		{disabled}
		{placeholder}
		maxlength={7}
		spellcheck={false}
		class="font-mono"
		onchange={(event) => typed(event.currentTarget.value)}
	/>
</div>
