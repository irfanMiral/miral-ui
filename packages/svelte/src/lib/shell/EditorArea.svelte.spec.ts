import { expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Workbench } from '../kernel/workbench.svelte';
import EditorHarness from './EditorHarness.svelte';

it('keeps a page mounted, with what was typed, when its tab gets another title', async () => {
	const workbench = new Workbench('editor-test', () => {});
	workbench.views.register({
		type: 'probe',
		pattern: '/probe',
		title: () => 'Probe',
		component: () => import('./EditorProbeHarness.svelte')
	});
	workbench.tabs.open('/probe', { title: 'Probe' });
	await render(EditorHarness, { workbench });

	const note = page.getByLabelText('Note');
	await userEvent.fill(note, 'mine');
	await expect.poll(() => workbench.tabs.active?.title).toBe('Order 1');
	workbench.tabs.retitle(workbench.tabs.active!.id, 'Order 1, paid');
	await new Promise((done) => setTimeout(done, 50));
	await expect.element(note).toHaveValue('mine');
	expect(document.body.dataset.mounts).toBe('1');
});

it('keeps what was typed in a tab while another one is in view', async () => {
	delete document.body.dataset.mounts;
	const workbench = new Workbench('editor-keep', () => {});
	workbench.views.register({
		type: 'probe',
		pattern: '/probe/:id',
		title: () => 'Probe',
		component: () => import('./EditorProbeHarness.svelte')
	});
	workbench.tabs.open('/probe/1', { title: 'One' });
	const first = workbench.tabs.active!;
	await render(EditorHarness, { workbench });
	await userEvent.fill(page.getByLabelText('Note').first(), 'mine');
	workbench.tabs.open('/probe/2', { title: 'Two' });
	await new Promise((done) => setTimeout(done, 50));
	workbench.tabs.activate(first.id);
	await new Promise((done) => setTimeout(done, 50));
	await expect.element(page.getByLabelText('Note').first()).toHaveValue('mine');
	expect(document.body.dataset.mounts).toBe('2');
});
