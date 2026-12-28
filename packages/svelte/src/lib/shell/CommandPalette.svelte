<script lang="ts">
	import type { Snippet } from 'svelte';
	import { CheckIcon, EyeIcon, EyeOffIcon, SearchIcon } from '@lucide/svelte';
	import {
		Command,
		CommandEmpty,
		CommandGroup,
		CommandGroupLabel,
		CommandInput,
		CommandItem,
		CommandItemIcon,
		CommandList
	} from '@ui-sdk/svelte/command';
	import { Dialog, DialogBackdrop, DialogContent, DialogTitle } from '@ui-sdk/svelte/dialog';

	import type { PaletteItem } from './types';

	interface Props {
		items: PaletteItem[];
		/** Runs the chosen command; the palette closes first. */
		onrun: (value: string) => void;
		title: string;
		placeholder: string;
		empty: string;
		open?: boolean;
		/** The open page's own search. When given, the box searches that page first. */
		scope?: { label: string; value: string; set: (value: string) => void };
		scopeLabels?: { placeholder: (where: string) => string; hint: string; clear: string };
		/** Lives in the title bar: the box itself turns into the input and the results drop down
		 *  under it, like VS Code. `trigger` is what the closed box looks like. Without it the
		 *  palette is a dialog, for a phone or a hidden title bar. */
		trigger?: Snippet;
	}

	let {
		items,
		onrun,
		title,
		placeholder,
		empty,
		open = $bindable(false),
		scope,
		scopeLabels,
		trigger
	}: Props = $props();

	// Scoped search: what is typed filters the page behind the box. Backspace on an empty box
	// leaves the scope, which turns the box back into the page and command finder.
	let scoped = $state(true);
	let term = $state('');
	let timer: ReturnType<typeof setTimeout> | undefined;
	let root: HTMLElement | undefined = $state();
	const inScope = $derived(Boolean(scope && scopeLabels) && scoped);

	const focusInput = () => queueMicrotask(() => root?.querySelector('input')?.focus());

	$effect(() => {
		if (!open) return;
		scoped = true;
		term = scope?.value ?? '';
		// The dialog mounts its content after `open` flips.
		focusInput();
	});

	// The inline box closes when the pointer goes anywhere else or Escape is pressed.
	$effect(() => {
		if (!open || !trigger) return;
		const away = (event: PointerEvent) => {
			if (root && !root.contains(event.target as Node)) open = false;
		};
		window.addEventListener('pointerdown', away, true);
		return () => window.removeEventListener('pointerdown', away, true);
	});

	function typed(value: string) {
		term = value;
		clearTimeout(timer);
		timer = setTimeout(() => scope?.set(value), 250);
	}
	function scopeKey(event: KeyboardEvent) {
		if (event.key === 'Enter') {
			event.preventDefault();
			clearTimeout(timer);
			scope?.set(term);
			open = false;
		} else if (event.key === 'Backspace' && term === '') {
			scoped = false;
			focusInput();
		}
	}
	function rootKey(event: KeyboardEvent) {
		if (event.key === 'Escape' && trigger) {
			event.preventDefault();
			open = false;
		}
	}

	const groups = $derived(
		[...Map.groupBy(items, (item) => item.group)].map(([name, list]) => ({ name, list }))
	);

	// Opening is the app's job (the `view.palette` command), so a shortcut can be rebound.
	function run(value: string) {
		open = false;
		onrun(value);
	}

	const bare = 'border:0;box-shadow:none;outline:none;background:transparent';
</script>

{#snippet scopedBox()}
	<div class={trigger ? 'miral-searchrow' : 'flex items-center gap-2 px-3 py-2'}>
		<SearchIcon aria-hidden="true" class="size-3.5 shrink-0 text-muted-foreground" />
		{#if scope && scopeLabels}
			<span class="rounded bg-selected px-1.5 text-xs leading-5 font-medium whitespace-nowrap">
				{scope.label}
			</span>
			<input
				type="search"
				class="min-w-0 flex-1 py-0 text-sm"
				style={bare}
				value={term}
				placeholder={scopeLabels.placeholder(scope.label)}
				aria-label={scopeLabels.placeholder(scope.label)}
				oninput={(event) => typed(event.currentTarget.value)}
				onkeydown={scopeKey}
			/>
		{/if}
	</div>
	{#if scopeLabels}
		<p
			class={trigger
				? 'miral-searchdrop px-3 py-2 text-xs text-muted-foreground'
				: 'border-t border-border px-3 py-2 text-xs text-muted-foreground'}
		>
			{scopeLabels.hint}
		</p>
	{/if}
{/snippet}

{#snippet finder()}
	<Command
		onAction={run}
		class={trigger
			? 'relative w-full overflow-visible! rounded-none border-0 bg-transparent shadow-none'
			: 'w-full rounded-none border-0 shadow-none'}
	>
		<div data-slot="row" class={trigger ? 'miral-searchrow' : undefined}>
			<SearchIcon aria-hidden="true" />
			<CommandInput
				aria-label={title}
				{placeholder}
				style={trigger ? bare : undefined}
				class={trigger ? 'min-w-0 flex-1 py-0 text-sm' : undefined}
			/>
		</div>
		<div class={trigger ? 'miral-searchdrop' : undefined}>
			<CommandEmpty>{empty}</CommandEmpty>
			<CommandList class="max-h-[min(34rem,70vh)]">
				{#each groups as group (group.name)}
					<CommandGroup>
						<CommandGroupLabel>{group.name}</CommandGroupLabel>
						{#each group.list as item (item.value)}
							<CommandItem value={item.value} keywords={item.keywords}>
								{#if item.icon}
									<CommandItemIcon><item.icon /></CommandItemIcon>
								{/if}
								{item.label}
								{#if item.hint}
									<kbd class="ms-auto ps-4 font-sans text-2xs text-muted-foreground">
										{item.hint}
									</kbd>
								{/if}
								{#if item.mark}
									<span
										class={['text-muted-foreground', item.hint ? 'ps-3' : 'ms-auto ps-4']}
										aria-hidden="true"
									>
										{#if item.mark === 'check'}<CheckIcon class="size-3.5" />
										{:else if item.mark === 'eye'}<EyeIcon class="size-3.5" />
										{:else}<EyeOffIcon class="size-3.5 opacity-50" />{/if}
									</span>
								{/if}
							</CommandItem>
						{/each}
					</CommandGroup>
				{/each}
			</CommandList>
		</div>
	</Command>
{/snippet}

{#if trigger}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div bind:this={root} class="relative w-full min-w-0" onkeydown={rootKey}>
		{#if open}
			{#if inScope}
				{@render scopedBox()}
			{:else}
				{@render finder()}
			{/if}
		{:else}
			{@render trigger()}
		{/if}
	</div>
{:else}
	<Dialog bind:open>
		<DialogBackdrop />
		<DialogContent
			class="mt-[12vh] mb-auto w-[38rem] max-w-[calc(100vw-2rem)] gap-0 overflow-hidden p-0"
		>
			<DialogTitle class="sr-only">{title}</DialogTitle>
			<div bind:this={root}>
				{#if inScope}
					{@render scopedBox()}
				{:else}
					{@render finder()}
				{/if}
			</div>
		</DialogContent>
	</Dialog>
{/if}
