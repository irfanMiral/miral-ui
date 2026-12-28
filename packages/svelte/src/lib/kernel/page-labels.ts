import { getContext, setContext } from 'svelte';

const KEY = Symbol('miral.page-labels');

/** Words a page part needs from the shell that holds it. */
export interface PageLabels {
	/** Names the button that holds the header's controls when the header is too narrow for them. */
	tools: string;
	/** Names the button that holds a page's own buttons there. */
	more: string;
}

export const setPageLabels = (labels: PageLabels) => setContext(KEY, labels);
export const getPageLabels = () => getContext<PageLabels | undefined>(KEY);
