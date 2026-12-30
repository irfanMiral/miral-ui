<!--
	@component
	The frame of a signed-in app: theme, account menu, sign out, the tab strip's link to the router,
	and the way back to sign in when the session ends. An app passes
	its modules, its menu and its addresses.

	The router comes in as props, so this package does not depend on SvelteKit.
-->
<script lang="ts">
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import SlidersIcon from '@lucide/svelte/icons/sliders-horizontal';
	import UserCogIcon from '@lucide/svelte/icons/user-cog';
	import { onDestroy, onMount, tick, untrack, type Snippet } from 'svelte';
	import type { DockEntry } from '../kernel/dock-state.svelte';
	import { setWorkbench, type Workbench } from '../kernel/workbench.svelte';
	import { clearDrafts } from '../storage/drafts';
	import { appearance } from '../storage/appearance.svelte';
	import { personChanged, welcomePerson } from '../storage/person';
	import { watchPointer } from '../storage/pointer.svelte';
	import { readSettings, syncSettings, type SaveSettings } from '../storage/settings';
	import { browserWindow } from '../storage/window';
	import type { AppLanguage, AppMessages, AppRouter, AppSession } from './app-types';
	import {
		densityAction,
		fontAction,
		languageAction,
		textSizeAction,
		themeAction
	} from './look-actions';
	import { shellLabels } from './shell-labels';
	import type { MenuAction, ShellModule } from './types';
	import WorkbenchLayout from './WorkbenchLayout.svelte';

	interface Props {
		id: string;
		workbench: Workbench;
		session: AppSession;
		router: AppRouter;
		modules: ShellModule[];
		messages: AppMessages;
		/** None for an app with only one. */
		language?: AppLanguage;
		/** The person's own settings page, opened from the account menu. */
		accountUrl?: string;
		/** The app's settings page, opened from the gear. */
		settingsUrl?: string;
		/** Entries of the Help menu: a page of the app opens as a tab, an address with a scheme in a new
		 *  window. The shortcuts list is always there. */
		help?: { id: string; label: string; href: string }[];
		/** More of the status bar, such as an open support session. */
		status?: Snippet;
		/** The state of the live connection, read in the status bar: `live`, `connecting` or `paused`, with the
		 *  words for it. Without it the bar says nothing about it. */
		live?: () => { state: 'live' | 'connecting' | 'paused'; label: string };
		/** What the right panel of the window holds, like the tickets. Without entries there is none. */
		dock?: DockEntry[];
		/** Which parts of the app this person works with; see `Workbench.shows`. */
		shows?: (part: string) => boolean;
		/** Keeps changed settings in the person's account; `session.user.settings` brings them back.
		 *  Without it they stay in this browser. */
		saveSettings?: SaveSettings;
		/** Where a person without a session goes, and where the sign out form is sent. */
		signInUrl?: string;
		signOutUrl?: string;
		/** The tab's name at an address no view answers. */
		missingTitle?: string;
		/** Shown at the start of the title bar and the phone's top bar, such as the app's mark. */
		logo?: Snippet;
		/** The page at such an address. */
		children: Snippet;
	}

	const {
		id,
		workbench,
		session,
		router,
		modules,
		messages: m,
		language,
		accountUrl,
		settingsUrl,
		help = [],
		status,
		live,
		dock,
		shows,
		saveSettings,
		signInUrl = '/login',
		signOutUrl = '/logout',
		missingTitle,
		logo,
		children
	}: Props = $props();

	const path = $derived(router.url.split('?')[0]);

	untrack(() => setWorkbench(workbench));

	// Signed in on this very page a moment ago. When it belonged to somebody else before, their lists
	// and drafts are still in its memory: start over.
	if (typeof document !== 'undefined' && untrack(() => session.user)) {
		if (welcomePerson()) readSettings();
		else location.reload();
	}

	// Large, and no page waits for it: loaded when the browser has nothing else to do.
	$effect(() => {
		let stop: (() => void) | undefined;
		let gone = false;
		const timer = setTimeout(() => {
			void import('../agent').then(({ startAgent }) => {
				if (!gone) stop = startAgent((what) => confirm(what));
			});
		}, 2000);
		return () => {
			gone = true;
			clearTimeout(timer);
			stop?.();
		};
	});

	// The server wrote the saved look on <html>, so nothing flips after load. An app without a
	// server of its own, and one left open while another tab changed it, read it here.
	$effect(() => {
		const read = () => {
			// The page still shows the last person, while the server already answers for the next one.
			if (personChanged()) location.reload();
			else appearance.read();
		};
		read();
		window.addEventListener('focus', read);
		return () => window.removeEventListener('focus', read);
	});

	// Before the pages are made: they read their settings once.
	if (typeof document !== 'undefined')
		onDestroy(
			untrack(() =>
				session.user && saveSettings
					? syncSettings(session.user.settings ?? {}, saveSettings)
					: () => {}
			)
		);

	const saved = untrack(() => session.window ?? browserWindow(id));

	/** Closes tabs this app no longer has or this person may not open, and names the rest in the
	 *  language of today. */
	function tidyTabs() {
		for (const { id, url, title } of workbench.tabs.tabs) {
			if (!workbench.views.resolve(url)) {
				void workbench.tabs.close(id);
				continue;
			}
			const name = workbench.menuTitle(url.split('?')[0]) ?? (title || workbench.titleOf(url));
			workbench.tabs.retitle(id, name || url);
		}
	}

	// The window as it was left, with the page being rendered in front.
	let leftEmpty = false;
	untrack(() => {
		const entries = () => modules.flatMap((module) => module.items);
		workbench.menuTitle = (path) => entries().find((item) => item.href === path)?.label;
		workbench.panel.restore(saved.panel);
		if (!session.user) return;
		workbench.tabs.restore(saved.tabs);
		tidyTabs();
		// Closed down to nothing, then refreshed: still nothing. Any other address is asked for.
		leftEmpty = !!saved.section && router.url === '/' && !workbench.tabs.active;
		if (!leftEmpty && workbench.views.resolve(router.url))
			workbench.tabs.open(router.url, { title: workbench.titleOf(router.url) });
	});
	onMount(() => {
		watchPointer();
		workbench.tabs.load();
		tidyTabs();
	});

	// Nobody is signed in: the pages for that are outside the workbench.
	$effect(() => {
		if (!session.user) router.goto(signInUrl);
	});

	// The router reached an address: record it in the strip.
	let booted = false;
	untrack(() => router.afterNavigate)(() => {
		if (!session.user) return;
		void tick().then(() => {
			const first = !booted;
			booted = true;
			if (first && leftEmpty) return;
			workbench.arrived(router.url, workbench.titleOf(router.url) || missingTitle || path, first);
		});
	});

	let signOut: HTMLFormElement | undefined = $state();
	const actions = $derived<MenuAction[]>([
		...(accountUrl
			? [
					{
						id: 'account',
						label: m.account_title(),
						icon: UserCogIcon,
						run: () => workbench.open(accountUrl, m.account_title())
					}
				]
			: []),
		{ id: 'signout', label: m.sign_out(), icon: LogOutIcon, run: () => signOut?.requestSubmit() }
	]);
	// What the account menu holds is also in the bar: File has the person's pages and signing out,
	// View has the look and Run has refreshing. A choice is ticked through a context key.
	$effect(() => {
		const offs: (() => void)[] = [];
		const labels = shellLabels(m);
		const add = (command: Parameters<typeof workbench.command>[0]) =>
			offs.push(workbench.command(command));
		for (const action of [...actions, ...settings]) {
			if ('run' in action)
				add({
					id: `app.${action.id}`,
					title: action.label,
					menu: 'file',
					group: action.id === 'signout' ? 'exit' : 'person',
					run: action.run
				});
			else {
				workbench.context.set(`look.${action.id}`, action.value);
				for (const choice of action.choices)
					add({
						id: `app.${action.id}.${choice.value}`,
						title: choice.label,
						menu: 'view',
						group: 'look',
						submenu: action.label,
						checked: `look.${action.id} == '${choice.value}'`,
						run: () => action.choose(choice.value)
					});
			}
		}
		for (const entry of help)
			add({
				id: `help.${entry.id}`,
				title: entry.label,
				menu: 'help',
				group: 'pages',
				run: () =>
					/^[a-z]+:/.test(entry.href)
						? window.open(entry.href, '_blank', 'noopener')
						: workbench.open(entry.href, entry.label)
			});
		add({
			id: 'app.refresh',
			title: labels.refresh,
			menu: 'run',
			group: 'data',
			run: () => workbench.reload()
		});
		return () => offs.forEach((off) => off());
	});
	const settingsTitle = $derived(settingsUrl ? workbench.menuTitle(settingsUrl) : undefined);
	const settings = $derived<MenuAction[]>([
		// Only when this person's menu has the page.
		...(settingsUrl && settingsTitle
			? [
					{
						id: 'settings',
						label: settingsTitle,
						icon: SlidersIcon,
						run: () => workbench.open(settingsUrl, settingsTitle)
					}
				]
			: []),
		themeAction(m),
		densityAction(m),
		fontAction(m),
		textSizeAction(m),
		...(language ? [languageAction(m, language)] : [])
	]);
</script>

{#if session.user}
	<WorkbenchLayout
		{id}
		{workbench}
		{saved}
		{modules}
		user={{ name: session.user.display_name || session.user.email, email: session.user.email }}
		{actions}
		{settings}
		labels={shellLabels(m)}
		{path}
		{live}
		{dock}
		{shows}
		{status}
		{logo}
	>
		{#snippet fallback()}
			<div class="min-h-0 flex-1 overflow-auto p-4">{@render children()}</div>
		{/snippet}
	</WorkbenchLayout>
	<form
		method="POST"
		action={signOutUrl}
		bind:this={signOut}
		hidden
		onsubmit={(event) => {
			// Local drafts must be gone before the page leaves.
			event.preventDefault();
			const form = event.currentTarget;
			void clearDrafts().finally(() => form.submit());
		}}
	></form>
{/if}
