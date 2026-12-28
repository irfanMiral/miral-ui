<script lang="ts">
	import InboxIcon from '@lucide/svelte/icons/inbox';
	import type { Component } from 'svelte';

	const { text, icon: Icon = InboxIcon }: { text: string; icon?: Component } = $props();
</script>

<!-- Stands where content would be, so an empty block still looks like one. -->
<div class="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground">
	<Icon class="size-5" aria-hidden="true" />
	<p class="m-0">{text}</p>
</div>
