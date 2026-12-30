import { getContext, setContext } from 'svelte';
import { MediaQuery } from 'svelte/reactivity';
import { PHONE_QUERY } from '../storage/preferences';

const KEY = Symbol('miral.shell');

/** Phones and small tablets get the drawer and bottom bar layout. */
export const MOBILE_QUERY = PHONE_QUERY;

/**
 * What the parts of the shell share: which layout is showing and whether the sidebar drawer or
 * the tab switcher is open. Created by `AppShell` per page view, so nothing leaks between visitors.
 */
export class ShellState {
	readonly #query: MediaQuery;
	sidebarOpen = $state(false);
	switcherOpen = $state(false);

	/** @param phone What the server draws; the browser measures. */
	constructor(phone = false) {
		this.#query = new MediaQuery(MOBILE_QUERY, phone);
	}

	get mobile() {
		return this.#query.current;
	}
}

export const setShell = (shell: ShellState) => setContext(KEY, shell);
/** The shell the part is inside of; `undefined` outside an `AppShell`. */
export const getShell = () => getContext<ShellState | undefined>(KEY);
