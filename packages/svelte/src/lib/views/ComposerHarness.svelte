<!-- Two answer boxes that share one draft, like the panel and the page of the same conversation. -->
<script lang="ts">
	import { setWorkbench, Workbench } from '../kernel/workbench.svelte';
	import Composer from './Composer.svelte';

	const { onsend }: { onsend: (text: string) => Promise<void> } = $props();
	setWorkbench(new Workbench('test', () => {}, false));
	let draft = $state('');
	const words = { send: 'Send', errorText: () => 'Not sent' };
</script>

<Composer label="Panel" {...words} {onsend} bind:draft />
<Composer label="Page" {...words} {onsend} bind:draft />
