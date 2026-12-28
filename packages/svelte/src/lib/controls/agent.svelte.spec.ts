import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { createAgent } from '../agent';
import AgentHarness from './AgentHarness.svelte';

describe('agent bridge', () => {
	it('finds design controls by label and fills them', async () => {
		await render(AgentHarness);
		const agent = createAgent();
		const labels = agent.snapshot().map((c: { label?: string }) => c.label);
		expect(labels).toContain('Name');
		expect(labels).toContain('Plan');
		await agent.act({ steps: [{ ref: 'Name', action: 'setValue', args: ['Northwind'] }] });
		await expect.element(page.getByLabelText('Name')).toHaveValue('Northwind');
	});
});
