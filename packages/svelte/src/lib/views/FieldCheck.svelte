<!-- What the check of a field found out, kept in step with what is typed. -->
<script lang="ts">
	import { Button } from '@ui-sdk/svelte/button';
	import type { FieldFinding, FormField } from './types';

	interface Props {
		name: string;
		check: NonNullable<FormField['check']>;
		values: Record<string, string>;
		ontake: (value: string) => void;
	}
	const { name, check, values, ontake }: Props = $props();

	const tones = { good: 'text-success', bad: 'text-danger', plain: 'text-muted-foreground' };

	let found = $state.raw<FieldFinding>();
	const watched = $derived(
		JSON.stringify([name, ...(check.with ?? [])].map((one) => values[one] ?? ''))
	);

	$effect(() => {
		void watched;
		// An answer about an earlier value must not land on a newer one.
		let current = true;
		const timer = setTimeout(() => {
			void check
				.run({ ...values })
				.catch(() => undefined)
				.then((answer) => {
					if (current) found = answer;
				});
		}, 300);
		return () => {
			current = false;
			clearTimeout(timer);
		};
	});
</script>

<div role="status" class="flex flex-wrap items-center gap-x-3 gap-y-1">
	{#if found}
		<span class={tones[found.tone]}>{found.text}</span>
		{#if found.suggestion}
			{const { value, label } = $derived(found.suggestion)}
			<Button type="button" data-variant="outline" onclick={() => ontake(value)}>{label}</Button>
		{/if}
	{/if}
</div>
