<script lang="ts">
	import Button from '../controls/Button.svelte';
	import Field from '../controls/Field.svelte';
	import Input from '../controls/Input.svelte';
	import TabHeader from './TabHeader.svelte';
</script>

{#snippet lead()}
	<Field label="Group by"><Input value="Day" /></Field>
{/snippet}

{#snippet end()}
	<Button>Open the supplier account</Button>
	<Button>Read the list again</Button>
{/snippet}

<div class="miral-app"><TabHeader title="Sales" {lead} {end} /></div>
