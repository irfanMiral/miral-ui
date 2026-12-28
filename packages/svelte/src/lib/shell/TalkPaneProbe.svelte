<script lang="ts">
	import TalkPane from './TalkPane.svelte';

	let history = $state(false);
</script>

{#snippet tools()}
	<button type="button" onclick={() => (history = !history)}>History</button>
{/snippet}
{#snippet foot()}
	<textarea aria-label="Answer"></textarea>
{/snippet}
{#snippet older()}
	<p>Older talks</p>
{/snippet}

<TalkPane title="Late order" sub="WhatsApp" {tools} {foot} over={history ? older : undefined}>
	<p>Where is it?</p>
</TalkPane>
