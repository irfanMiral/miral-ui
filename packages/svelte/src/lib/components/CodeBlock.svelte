<script lang="ts">
	const { text }: { text: string } = $props();
</script>

<!-- Text whose lines and columns matter: a receipt, a log, a snippet. -->
<pre
	class="m-0 max-w-full self-start overflow-auto rounded-ui bg-muted p-3 font-mono text-sm">{text}</pre>
