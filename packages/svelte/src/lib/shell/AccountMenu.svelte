<script lang="ts">
	import { Avatar, AvatarFallback } from '@ui-sdk/svelte/avatar';
	import { Menu, MenuContent, MenuSeparator, MenuTrigger } from '@ui-sdk/svelte/menu';
	import ActionItems from './ActionItems.svelte';
	import { runAction } from './run-action';
	import type { MenuAction } from './types';

	interface Props {
		name: string;
		email: string;
		/** Names the trigger, like "Account". */
		label: string;
		actions: MenuAction[];
	}

	const { name, email, label, actions }: Props = $props();

	const initials = $derived(
		name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((word) => word[0]?.toUpperCase())
			.join('') || email[0]?.toUpperCase()
	);
</script>

<Menu onAction={runAction(actions)}>
	<MenuTrigger aria-label={label} title={name} class="rounded-md border-0 bg-transparent p-0">
		<Avatar>
			<AvatarFallback><span aria-hidden="true">{initials}</span></AvatarFallback>
		</Avatar>
	</MenuTrigger>
	<MenuContent side="right" align="end" class="min-w-56">
		<div class="px-3 py-2">
			<p class="truncate font-medium">{name}</p>
			<p class="truncate text-muted-foreground">{email}</p>
		</div>
		<MenuSeparator />
		<ActionItems {actions} />
	</MenuContent>
</Menu>
