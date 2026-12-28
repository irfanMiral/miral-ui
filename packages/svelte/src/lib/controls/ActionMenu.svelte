<script lang="ts">
	import { Menu, MenuContent, createMenuController } from '@ui-sdk/svelte/menu';

	import MenuItems from './MenuItems.svelte';

	interface Choice {
		id: string;
		label: string;
		run: () => unknown;
	}
	interface Props {
		/** Names the menu for screen readers. */
		label: string;
	}
	const { label }: Props = $props();

	const controller = createMenuController();
	let choices = $state.raw<Choice[]>([]);

	const pick = (id: string) => void choices.find((one) => one.id === id)?.run();

	/** Shows these choices where the right click was. Without any, the browser's own menu opens. */
	export function open(event: MouseEvent, list: Choice[]) {
		if (list.length === 0) return;
		event.preventDefault();
		event.stopPropagation();
		choices = list;
		// The menu key has no pointer, so its menu stands under what has the focus.
		const byKey = event.clientX === 0 && event.clientY === 0;
		const box = (event.target as Element).getBoundingClientRect();
		const anchor = byKey
			? { x: box.left + 16, y: box.bottom }
			: { x: event.clientX, y: event.clientY };
		void controller.open({ anchor });
	}
</script>

<Menu {controller} onAction={pick}>
	<MenuContent aria-label={label}>
		<MenuItems specs={choices.map(({ id, label }) => ({ id, label }))} onaction={pick} />
	</MenuContent>
</Menu>
