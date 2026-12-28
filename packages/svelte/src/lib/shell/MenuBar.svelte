<script lang="ts">
	import MenuIcon from '@lucide/svelte/icons/menu';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import {
		Menu,
		MenuContent,
		MenuSub,
		MenuSubContent,
		MenuSubTrigger,
		MenuTrigger
	} from '@ui-sdk/svelte/menu';
	import { untrack } from 'svelte';
	import MenuItems from '../controls/MenuItems.svelte';
	import type { MenuSpec } from '../controls/menu-entries';
	import { Menubar } from '@ui-sdk/svelte/menubar';
	import type { Workbench } from '../kernel/workbench.svelte';

	interface Props {
		workbench: Workbench;
		/** Names the bar for screen readers, like "Application menu". */
		label: string;
	}

	const { workbench, label }: Props = $props();

	// Which entries apply depends on context keys that are not reactive state, so the bar asks
	// again whenever one changes.
	let version = $state(0);
	$effect(() => workbench.context.subscribe(() => version++));

	// ui-sdk waits 100 ms after the pointer leaves an open trigger, in case it is on its way into the
	// menu. Along the bar that wait is all a person sees, and the way into a menu is straight down.
	function keepToTheBar(event: PointerEvent) {
		const target = event.target as Element;
		if (target.matches('[data-slot="menu-trigger"]') && !target.closest('[role="menu"]'))
			event.stopPropagation();
	}

	const specsOf = (menu: string): MenuSpec[] =>
		workbench.menus.entries(menu).map((entry) => ({
			id: entry.command,
			label: entry.title,
			disabled: !entry.enabled,
			shortcut: workbench.keybindings.shortcutOf(entry.command),
			group: entry.group,
			submenu: entry.submenu,
			checked: entry.checked
		}));

	const menus = $derived.by(() => {
		void version;
		return workbench.menus.menus().map((menu) => ({
			...menu,
			specs: specsOf(menu.id)
		}));
	});

	// The bar is measured at its natural width. Without room for all of it the menus fold into one
	// button, so a narrow window or a long language never cuts a word off.
	let room = $state<HTMLElement>();
	let natural = $state<HTMLElement>();
	let folded = $state(false);
	function measure() {
		if (room && natural) folded = natural.scrollWidth > room.clientWidth;
	}
	$effect(() => {
		if (!room) return;
		void menus;
		untrack(measure);
		const watch = new ResizeObserver(measure);
		watch.observe(room);
		return () => watch.disconnect();
	});
</script>

<div bind:this={room} class="relative flex-1" style="min-width: 0; overflow: hidden">
	<div
		bind:this={natural}
		style:width="max-content"
		class={folded ? 'pointer-events-none invisible absolute start-0 top-0 w-max' : 'w-max'}
		aria-hidden={folded ? 'true' : undefined}
		inert={folded}
	>
		<Menubar
			aria-label={label}
			class="border-0 bg-transparent p-0 shadow-none"
			onpointerleavecapture={keepToTheBar}
		>
			{#each menus as menu (menu.id)}
				<Menu onAction={(command) => void workbench.commands.execute(String(command))}>
					<MenuTrigger
						class="h-[calc(var(--miral-space)*6)] border-0 bg-transparent px-2 hover:bg-hover data-open:bg-hover"
					>
						{menu.label}
					</MenuTrigger>
					<MenuContent>
						<MenuItems
							specs={menu.specs}
							onaction={(command) => void workbench.commands.execute(command)}
						/>
					</MenuContent>
				</Menu>
			{/each}
		</Menubar>
	</div>
	{#if folded}
		<Menu onAction={(command) => void workbench.commands.execute(String(command))}>
			<MenuTrigger
				aria-label={label}
				class="h-[calc(var(--miral-space)*6)] border-0 bg-transparent px-2 hover:bg-hover data-open:bg-hover"
			>
				<MenuIcon class="size-4" aria-hidden="true" />
			</MenuTrigger>
			<MenuContent>
				{#each menus as menu (menu.id)}
					<MenuSub>
						<MenuSubTrigger>
							{menu.label}
							<ChevronRightIcon class="ms-auto rtl:-scale-x-100" aria-hidden="true" />
						</MenuSubTrigger>
						<MenuSubContent class="min-w-44">
							<MenuItems
								specs={menu.specs}
								onaction={(command) => void workbench.commands.execute(command)}
							/>
						</MenuSubContent>
					</MenuSub>
				{/each}
			</MenuContent>
		</Menu>
	{/if}
</div>
