<!-- Test helper: a Field wrapping an Input, as an app would use it. -->
<script lang="ts">
	import Field from './Field.svelte';
	import Input from './Input.svelte';

	interface Props {
		label: string;
		hint?: string;
		error?: string;
		required?: boolean;
	}
	const { label, hint, error, required }: Props = $props();
</script>

<Field {label} {hint} {error}>
	<Input {required} />
</Field>
