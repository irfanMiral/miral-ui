<script lang="ts">
	import CheckIcon from '@lucide/svelte/icons/check';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import {
		MenuCheckboxItem,
		MenuItem,
		MenuItemIndicator,
		MenuSeparator,
		MenuSub,
		MenuSubContent,
		MenuSubTrigger
	} from '@ui-sdk/svelte/menu';
	import { groupOf, menuNodes, type MenuSpec } from './menu-entries';

	interface Props {
		specs: MenuSpec[];
		/** Runs the entry that was picked. Ticked entries ask for it themselves: the menu's own
		 *  `onAction` does not reach an entry that holds a state. */
		onaction: (id: string) => void;
	}
	const { specs, onaction }: Props = $props();
	const nodes = $derived(menuNodes(specs));
	// One column for every entry: when some have an icon, the others keep its place empty.
	const spaced = $derived(specs.some((spec) => spec.icon));
</script>

<!-- The one drawing of a menu's entries. The bar, "...", right click and the account menu give it
     data, so they look and act alike. -->
{#snippet entry(spec: MenuSpec)}
	{#if spec.checked !== undefined}
		<MenuCheckboxItem
			value={spec.id}
			disabled={spec.disabled}
			closeOnSelect
			bind:checked={() => spec.checked ?? false, () => onaction(spec.id)}
		>
			<MenuItemIndicator><CheckIcon aria-hidden="true" /></MenuItemIndicator>
			{spec.label}
		</MenuCheckboxItem>
	{:else}
		<MenuItem value={spec.id} disabled={spec.disabled} shortcut={spec.shortcut}>
			{#if spec.icon}<spec.icon aria-hidden="true" />{:else if spaced}<span
					class="size-4 shrink-0"
					aria-hidden="true"
				></span>{/if}
			{spec.label}
		</MenuItem>
	{/if}
{/snippet}

{#each nodes as node, i ('spec' in node ? node.spec.id : `sub:${node.submenu}`)}
	{#if i > 0 && groupOf(nodes[i - 1]) !== groupOf(node)}<MenuSeparator />{/if}
	{#if 'spec' in node}
		{@render entry(node.spec)}
	{:else}
		<MenuSub>
			<MenuSubTrigger>
				{#if node.specs[0].icon}{const Icon = $derived(node.specs[0].icon)}<Icon
						aria-hidden="true"
					/>
				{:else if spaced}<span class="size-4 shrink-0" aria-hidden="true"></span>{/if}
				{node.submenu}
				<ChevronRightIcon class="ms-auto rtl:-scale-x-100" aria-hidden="true" />
			</MenuSubTrigger>
			<MenuSubContent class="min-w-44">
				{#each node.specs as spec (spec.id)}{@render entry(spec)}{/each}
			</MenuSubContent>
		</MenuSub>
	{/if}
{/each}
