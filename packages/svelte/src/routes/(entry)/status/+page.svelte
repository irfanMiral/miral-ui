<script lang="ts">
	import SearchXIcon from '@lucide/svelte/icons/search-x';
	import { Button, StatusView } from '../../../lib';
</script>

<StatusView
	icon={SearchXIcon}
	title="This page does not exist"
	text="The address may be old, or have a typing mistake in it."
	code="404"
>
	{#snippet actions()}<Button variant="primary" href="/">Go to the start page</Button>{/snippet}
</StatusView>
