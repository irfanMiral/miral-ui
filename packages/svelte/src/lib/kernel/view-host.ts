import { getContext, setContext } from 'svelte';
import { getWorkbench } from './workbench.svelte';

const KEY = Symbol('miral.view');

/** Which tab a view lives in and whether it is the one in front. Views that need it read it with
 *  `getViewHost()` instead of every view passing `tabId` and `active` down by hand. */
export interface ViewHostState {
	readonly tabId: string;
	readonly active: boolean;
	/** On screen. With two groups side by side, both show a page and one of them is active. */
	readonly visible: boolean;
	/** A view shown inside another (the right panel): its forms keep their own Save bar. */
	readonly embedded: boolean;
	/** The workbench's `revision`, standing still while the view is hidden. */
	readonly revision: number;
}

export const setViewHost = (state: ViewHostState) => setContext(KEY, state);
export const getViewHost = () => getContext<ViewHostState | undefined>(KEY);

/** What a view reads inside its load effect, `void changes.revision`, to load again when data changed.
 *  A view in a hidden tab waits until it is shown. Outside a tab it follows the workbench at once. */
export const getChanges = (): { readonly revision: number } => getViewHost() ?? getWorkbench();
