<script lang="ts">
	import { Button } from '@ui-sdk/svelte/button';

	interface Props {
		/** "3 new". */
		text: string;
		/** "Show". */
		action: string;
		onshow: () => void;
	}
	const { text, action, onshow }: Props = $props();
</script>

<!-- A quiet line over the rows: new rows wait here so nothing moves under the pointer. -->
<p
	role="status"
	class="m-0 flex items-center gap-2 px-4 py-1 text-muted-foreground md:px-(--miral-pad)"
>
	<span>{text}</span>
	<Button type="button" data-variant="ghost" onclick={onshow}>{action}</Button>
</p>
