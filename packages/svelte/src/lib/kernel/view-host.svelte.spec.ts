import { flushSync } from 'svelte';
import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ChangesHarness from './ChangesHarness.svelte';
import { Workbench } from './workbench.svelte';

it('loads a hidden view again only once it is shown', async () => {
	const workbench = new Workbench('test', () => undefined, false);
	const onload = vi.fn();
	const onloadoutside = vi.fn();
	const view = await render(ChangesHarness, { workbench, visible: true, onload, onloadoutside });
	expect(onload).toHaveBeenCalledTimes(1);

	flushSync(() => workbench.invalidate());
	expect(onload).toHaveBeenCalledTimes(2);

	await view.rerender({ visible: false });
	flushSync(() => workbench.invalidate());
	flushSync(() => workbench.invalidate());
	expect(onload).toHaveBeenCalledTimes(2);
	expect(onloadoutside).toHaveBeenCalledTimes(4);

	await view.rerender({ visible: true });
	expect(onload).toHaveBeenCalledTimes(3);

	await view.rerender({ visible: false });
	await view.rerender({ visible: true });
	expect(onload).toHaveBeenCalledTimes(3);
});
