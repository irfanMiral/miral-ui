export interface LinkTarget {
	href: string;
	/** What the link says, until the page itself gives its title. */
	text?: string;
	background: boolean;
}

type LinkClick = Pick<
	MouseEvent,
	'type' | 'button' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey' | 'target'
>;

/**
 * The tab a click on a link asks for, or undefined when the browser should handle the click.
 *
 * A link to a different page opens in its own tab next to the one you are on, so the list you came
 * from stays open. A link to the same page (paging, search, filters) changes it in place. Ctrl/Cmd
 * or middle click opens a background tab, like a browser.
 */
export function linkTarget(event: LinkClick, path: string): LinkTarget | undefined {
	const link = (event.target as Element | null)?.closest?.('a[href]');
	const href = link?.getAttribute('href');
	if (!link || !href?.startsWith('/') || href.startsWith('//')) return;
	if (link.hasAttribute('download') || link.hasAttribute('data-sveltekit-reload')) return;
	if ((link.getAttribute('target') || '_self') !== '_self') return;

	const text = link.textContent?.trim().slice(0, 60) || undefined;
	const left = event.type === 'click' && event.button === 0;
	const middle = event.type === 'auxclick' && event.button === 1;
	if (middle || (left && (event.ctrlKey || event.metaKey))) return { href, text, background: true };
	if (!left || event.altKey) return;
	if (event.shiftKey || href.split(/[?#]/)[0] !== path) return { href, text, background: false };
}
