<script lang="ts" generics="T extends { id: string }">
	import { untrack } from 'svelte';
	import type { RowState } from './types';

	interface Props {
		rows: T[];
		state: (row: T) => RowState | undefined;
		name?: (row: T) => string;
	}
	const { rows, state: stateOf, name }: Props = $props();

	let said = $state('');
	let known: Map<string, string> | undefined;
	// What a row says when it comes in is read with the row. Only what changes afterwards is news.
	$effect(() => {
		const now = new Map(
			rows.map((row) => {
				const status = stateOf(row)?.status;
				const text = !status || status.kind === 'busy' ? '' : status.text;
				return [row.id, text && [name?.(row), text].filter(Boolean).join(': ')];
			})
		);
		const news = [...now].filter(([id, text]) => text && (known?.get(id) ?? text) !== text);
		known = now;
		if (news.length) untrack(() => (said = news.map(([, text]) => text).join('. ')));
	});
</script>

<div class="sr-only" role="status">{said}</div>
