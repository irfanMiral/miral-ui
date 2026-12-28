<script lang="ts">
	interface Props {
		name: string;
		/** Without a name when it was given up. */
		ondone: (name?: string) => void;
	}
	const { name, ondone }: Props = $props();

	let done = false;
	function finish(value?: string) {
		// Taking the field away also blurs it.
		if (done) return;
		done = true;
		ondone(value);
	}

	function start(input: HTMLInputElement) {
		input.value = name;
		input.focus();
		input.select();
	}

	function keys(event: KeyboardEvent) {
		// The tree would take letters and arrows for itself.
		event.stopPropagation();
		if (event.key === 'Enter') finish((event.currentTarget as HTMLInputElement).value);
		if (event.key === 'Escape') finish();
	}
	const hold = (event: Event) => event.stopPropagation();
</script>

<input
	class="miral-tree-rename"
	aria-label={name}
	{@attach start}
	onkeydown={keys}
	onpointerdown={hold}
	onclick={hold}
	onblur={(event) => finish(event.currentTarget.value)}
/>
