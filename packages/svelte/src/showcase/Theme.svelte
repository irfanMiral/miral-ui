<script lang="ts">
	import { appearance, Field, PageView, savePreference, Section, Select } from '../lib';
	import { asPalette, PALETTE, palettes } from './palette';

	const label = (value: string) => ({ value, label: value[0].toUpperCase() + value.slice(1) });
	const densities = ['compact', 'comfortable', 'touch'].map(label);
	const colours = [
		'background',
		'surface',
		'foreground',
		'muted-foreground',
		'border',
		'primary',
		'success',
		'warning',
		'danger'
	];
	const sizes = ['text-2xs', 'text-xs', 'text-sm', 'text-md'];

	const root = document.documentElement;
	let palette = $state(asPalette(root.dataset.palette));
	$effect(() => {
		root.dataset.palette = palette;
		savePreference(PALETTE, palette);
	});
</script>

<PageView title="Theme">
	<Section
		title="Try it"
		hint="Applies to the whole window. The gear has light, dark and density too."
	>
		<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
			<Field label="Palette"><Select bind:value={palette} items={palettes.map(label)} /></Field>
			<Field label="Density"><Select bind:value={appearance.density} items={densities} /></Field>
		</div>
	</Section>
	<Section title="Colours">
		<div class="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
			{#each colours as colour (colour)}
				<div class="flex flex-col gap-1">
					<span
						class="h-12 rounded-md border border-border"
						style:background="var(--miral-{colour})"
					></span>
					<span class="text-xs text-muted-foreground">{colour}</span>
				</div>
			{/each}
		</div>
	</Section>
	<Section title="Type scale">
		{#each sizes as size (size)}
			<p class="m-0 {size}">{size}: The quick brown fox, Pijamalı hasta yağız şoföre</p>
		{/each}
	</Section>
</PageView>
