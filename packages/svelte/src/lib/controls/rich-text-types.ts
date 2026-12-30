import type { Component } from 'svelte';

/** The words of the formatting toolbar. */
export interface RichTextLabels {
	bold: string;
	italic: string;
	heading: string;
	bullets: string;
	numbers: string;
	link: string;
	/** Names the box a link's address is typed in. */
	address: string;
	apply: string;
	unlink: string;
}

/** A rich text editor component passed to `FormView` from `@miral-ui/svelte/editor`. */
export type RichTextEditor = Component<
	{ value: string; label: string; tools: RichTextLabels },
	Record<string, never>,
	'value'
>;
