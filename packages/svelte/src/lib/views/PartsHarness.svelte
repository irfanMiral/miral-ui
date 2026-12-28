<script lang="ts">
	import { setWorkbench, Workbench } from '../kernel/workbench.svelte';
	import FormView from './FormView.svelte';
	import RecordView from './RecordView.svelte';

	interface Props {
		/** The record already holds a recipe: the page says so for its tab and its field. */
		filled?: boolean;
	}
	const { filled = false }: Props = $props();

	const workbench = new Workbench('test', () => {}, false);
	setWorkbench(workbench);
	workbench.shows = (part) => part !== 'catalog.recipe';
</script>

{#snippet general()}General content{/snippet}
{#snippet recipe()}Recipe content{/snippet}

<RecordView
	title="Dish"
	tabs={[
		{ id: 'general', label: 'General', content: general },
		{ id: 'recipe', label: 'Recipe', content: recipe, part: 'catalog.recipe', filled }
	]}
/>
<FormView
	tabId="t1"
	revealFilled
	fields={[
		{ name: 'name', label: 'Name' },
		{ name: 'recipe', label: 'Recipe text', part: 'catalog.recipe' },
		{ name: 'cooked', label: 'Cooked here', type: 'switch', part: 'catalog.recipe' }
	]}
	initial={{ name: 'Soup', recipe: filled ? 'Boil water' : '', cooked: 'true' }}
	submit={async () => {}}
	errorText={String}
	labels={{ save: 'Save', saving: 'Saving', saved: 'Saved', cancel: 'Discard' }}
/>
