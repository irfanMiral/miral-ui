import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { startAgent } from './agent';
import AgentMarkHarness from './controls/AgentMarkHarness.svelte';

interface Tool {
	name: string;
	execute: (input: unknown) => Promise<unknown>;
}

/** Stands in for the browser whose own agent uses the page. */
let tools: Tool[] = [];
const press = (label: string) =>
	tools
		.find((tool) => tool.name.endsWith('act'))!
		.execute({ steps: [{ ref: label, action: 'press', args: [] }] });

describe('startAgent', () => {
	let stop = () => {};
	beforeEach(() => {
		tools = [];
		Object.defineProperty(document, 'modelContext', {
			configurable: true,
			value: { registerTool: async (tool: Tool) => void tools.push(tool) }
		});
	});
	afterEach(() => {
		stop();
		Reflect.deleteProperty(document, 'modelContext');
	});

	it('runs a plain step', async () => {
		const onclick = vi.fn();
		await render(AgentMarkHarness, { onclick });
		stop = startAgent();
		await press('Refresh');
		expect(onclick).toHaveBeenCalledOnce();
	});

	it('refuses a marked step when nobody can be asked', async () => {
		const onclick = vi.fn();
		await render(AgentMarkHarness, { onclick });
		stop = startAgent();
		await press('Close account');
		expect(onclick).not.toHaveBeenCalled();
	});

	it('leaves a marked step to the person, also after it was started again', async () => {
		const onclick = vi.fn();
		await render(AgentMarkHarness, { onclick });
		startAgent(() => true)();
		tools = [];
		const ask = vi.fn(() => false);
		stop = startAgent(ask);
		await press('Close account');
		expect(ask).toHaveBeenCalledExactlyOnceWith('Closes the account for good.');
		expect(onclick).not.toHaveBeenCalled();
	});
});
