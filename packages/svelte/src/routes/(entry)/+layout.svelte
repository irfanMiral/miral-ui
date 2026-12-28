<script lang="ts">
	import type { Snippet } from 'svelte';
	import { EntryFrame, messagesFrom } from '../../lib';
	import words from '../../../messages/en.json';

	const { children }: { children: Snippet } = $props();
</script>

<EntryFrame name="Miral UI" messages={messagesFrom({ ...words, app_name: 'Miral UI' })}>
	{@render children()}
</EntryFrame>
