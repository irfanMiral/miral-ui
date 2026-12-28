<script lang="ts">
	import { encode } from 'uqr';

	/** An address or text as a code a phone camera reads. */
	interface Props {
		value: string;
		/** Said instead of the picture, like "Code of table 4". */
		label: string;
	}

	const { value, label }: Props = $props();

	// Scanners want an empty edge of four modules around the code.
	const EDGE = 4;
	const code = $derived(encode(value, { ecc: 'M', border: EDGE }));
	const dark = $derived(
		code.data.flatMap((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : ''))).join('')
	);
</script>

<!-- Dark on light in every theme: many scanners cannot read an inverted code. -->
<svg
	role="img"
	aria-label={label}
	viewBox="0 0 {code.size} {code.size}"
	class="miral-qr block aspect-square w-full"
	shape-rendering="crispEdges"
>
	<path d="M0 0h{code.size}v{code.size}h-{code.size}z" class="miral-qr-paper" />
	<path d={dark} class="miral-qr-ink" />
</svg>
