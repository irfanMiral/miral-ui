import { getContext, setContext } from 'svelte';
import { getViewHost } from '../kernel/view-host';
import { getWorkbench } from '../kernel/workbench.svelte';

const KEY = Symbol('miral.head');

/** Said by a view that draws the head of the page itself. */
export const setHeaded = () => setContext(KEY, true);

/** The title for a view that may be a whole page, like the form of a new record: the one of its tab.
 *  Empty when a view around it has the head already, in the right panel and outside the workbench. */
export function pageTitle(): () => string {
	const host = getViewHost();
	if (!host || host.embedded || getContext(KEY)) return () => '';
	const { tabs } = getWorkbench();
	return () => tabs.tabs.find((tab) => tab.id === host.tabId)?.title ?? '';
}

const NAMED = Symbol('miral.named');

/** For a pane that shows a record page and draws the title itself: it is told what the page is called. */
export const setTitleReader = (read: (title: string) => void) => setContext(NAMED, read);
export const titleReader = () => getContext<((title: string) => void) | undefined>(NAMED);
