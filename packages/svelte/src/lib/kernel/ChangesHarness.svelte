<script lang="ts">
	import { untrack } from 'svelte';
	import ChangesProbe from './ChangesProbe.svelte';
	import ViewHost from './ViewHost.svelte';
	import { setWorkbench, type Workbench } from './workbench.svelte';

	interface Props {
		workbench: Workbench;
		visible: boolean;
		onload: () => void;
		onloadoutside: () => void;
	}
	const { workbench, visible, onload, onloadoutside }: Props = $props();
	setWorkbench(untrack(() => workbench));
</script>

<ViewHost tabId="t1" active={visible} {visible}><ChangesProbe {onload} /></ViewHost>
<ChangesProbe onload={onloadoutside} />
