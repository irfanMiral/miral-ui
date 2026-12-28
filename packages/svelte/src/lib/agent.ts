import { createAgent, registerTools } from '@ui-sdk/svelte/agent';

type Ask = (what: string) => boolean | Promise<boolean>;

let current: ReturnType<typeof createAgent> | undefined;
let asking: Ask | undefined;

/**
 * Lets an agent read and operate the page through the design controls.
 * Browser only: call it once from an app's root layout, in onMount.
 * Steps marked `data-agent-confirm` go through `ask`; with no `ask` they are refused.
 * Returns a function that detaches it.
 */
export function startAgent(ask?: Ask): () => void {
	if (typeof document === 'undefined') return () => {};
	asking = ask;
	current ??= createAgent({
		allow: ({ confirm }) => !confirm || (asking?.(confirm) ?? false)
	});
	// The page's own agent above has decided already; asking here too would ask twice.
	const off = registerTools(current, { allow: () => true });
	return () => {
		off();
		if (asking === ask) asking = undefined;
	};
}

export { createAgent };
