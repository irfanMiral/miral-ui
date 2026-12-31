<script lang="ts">
	import HeadTools from './HeadTools.svelte';
	import { useTabForm } from './use-tab-form.svelte';

	let text = $state('');
	const dirty = $derived(text.length > 0);

	useTabForm(() => ({
		name: 'Store',
		dirty: () => dirty,
		save: async () => undefined,
		discard: () => (text = ''),
		errorText: (error) => String(error),
		labels: {
			save: 'Save',
			saving: 'Saving',
			cancel: 'Cancel',
			unsaved: 'Unsaved',
			keep: 'Keep'
		}
	}));
</script>

<HeadTools>
	<span>Turkish</span>
</HeadTools>
<label>
	Summary
	<input bind:value={text} />
</label>
