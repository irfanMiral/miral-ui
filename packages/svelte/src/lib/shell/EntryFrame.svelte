<!--
	@component
	Around the pages for people who are not in the app yet, or cannot be: signing in, a new password,
	a page that does not exist. It loads nothing of the workbench. Keep it in the layout those pages
	share, so going from one to the next changes only the middle.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { appearance } from '../storage/appearance.svelte';
	import type { AppLanguage, LookMessages } from './app-types';
	import { languageAction, themeAction } from './look-actions';
	import ManageMenu from './ManageMenu.svelte';

	interface Props {
		/** The name of the app, above the page. */
		name: string;
		homeUrl?: string;
		/** Instead of the first letter of the name, such as a picture. */
		logo?: Snippet;
		messages: LookMessages & { manage: () => string };
		language?: AppLanguage;
		children: Snippet;
	}
	const { name, homeUrl = '/', logo, messages: m, language, children }: Props = $props();

	$effect(() => appearance.read());
</script>

<div class="miral-app overflow-y-auto bg-background text-foreground">
	<div class="flex min-h-full flex-col px-4 pt-4 pb-[12vh]">
		<header class="flex justify-end">
			<ManageMenu
				label={m.manage()}
				actions={[themeAction(m), ...(language ? [languageAction(m, language)] : [])]}
			/>
		</header>
		<main class="m-auto flex w-full max-w-sm flex-col gap-6">
			<a href={homeUrl} class="flex items-center gap-2 self-center text-foreground no-underline">
				{#if logo}
					{@render logo()}
				{:else}
					<span
						class="flex size-8 items-center justify-center rounded-lg bg-primary text-base font-semibold text-primary-foreground"
						aria-hidden="true"
					>
						{name[0]}
					</span>
				{/if}
				<span class="text-(length:--miral-text-lg) font-semibold">{name}</span>
			</a>
			{@render children()}
		</main>
	</div>
</div>
