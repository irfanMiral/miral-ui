import { describe, expect, it } from 'vitest';
import { ActionRunner, type ActionDef, type ActionPorts, type AuditRecord } from './actions';

function setup(over: Partial<ActionPorts> = {}) {
	const audit: AuditRecord[] = [];
	const queue: { key: string; command: string; args: unknown }[] = [];
	const notes: { command: string; undo: boolean }[] = [];
	const asked: string[] = [];
	const ports: ActionPorts = {
		can: () => true,
		online: () => true,
		ask: async (_level, plan) => (asked.push(plan), true),
		notifyDone: (command, undo) => notes.push({ command, undo: !!undo }),
		audit: (r) => audit.push(r),
		enqueue: (i) => queue.push(i),
		now: () => 1,
		key: () => 'k1',
		...over
	};
	return { runner: new ActionRunner(ports), audit, queue, notes, asked };
}

const archive = (over: Partial<ActionDef<string[]>> = {}): ActionDef<string[]> => ({
	id: 'catalog.product.archive',
	permission: 'catalog.product.write',
	confirm: 'undo',
	offline: 'queue',
	plan: (ids) => `will archive ${ids.length} products`,
	run: async () => ({ undo: async () => {} }),
	...over
});

describe('action runner', () => {
	it('runs, audits with surface and reversibility, offers undo', async () => {
		const t = setup();
		t.runner.register(archive());
		expect(await t.runner.run('catalog.product.archive', ['a'], 'terminal')).toBe('done');
		expect(t.audit[0]).toMatchObject({ surface: 'terminal', result: 'done', reversible: true });
		expect(t.notes).toEqual([{ command: 'catalog.product.archive', undo: true }]);
	});

	it('refuses an unknown command or a missing permission, and says so in the audit', async () => {
		const t = setup({ can: () => false });
		t.runner.register(archive());
		expect(t.runner.available('catalog.product.archive')).toEqual({
			ok: false,
			reason: 'permission'
		});
		expect(await t.runner.run('catalog.product.archive', [])).toBe('refused');
		expect(await t.runner.run('nope', [])).toBe('refused');
		expect(t.audit.map((a) => a.result)).toEqual(['refused', 'refused']);
	});

	it('asks first on confirm levels, and stops on no', async () => {
		let ran = false;
		const t = setup({ ask: async () => false });
		t.runner.register(archive({ confirm: 'confirm', run: async () => void (ran = true) }));
		expect(await t.runner.run('catalog.product.archive', ['a', 'b'])).toBe('cancelled');
		expect(ran).toBe(false);
		expect(t.audit[0].result).toBe('cancelled');
	});

	it('queues while offline with a replay key; online-only is refused', async () => {
		const t = setup({ online: () => false });
		t.runner.register(archive());
		t.runner.register(archive({ id: 'pay.card', permission: undefined, offline: 'online-only' }));
		expect(await t.runner.run('catalog.product.archive', ['a'])).toBe('queued');
		expect(t.queue).toEqual([{ key: 'k1', command: 'catalog.product.archive', args: ['a'] }]);
		expect(t.runner.available('pay.card')).toEqual({ ok: false, reason: 'offline' });
		expect(await t.runner.run('pay.card', [])).toBe('refused');
	});

	it('records a failure and does not announce success', async () => {
		const t = setup();
		t.runner.register(
			archive({
				run: async () => {
					throw new Error('boom');
				}
			})
		);
		expect(await t.runner.run('catalog.product.archive', [])).toBe('failed');
		expect(t.audit[0]).toMatchObject({ result: 'failed', error: 'boom' });
		expect(t.notes).toEqual([]);
	});

	it('plans without running', () => {
		const t = setup();
		t.runner.register(archive());
		expect(t.runner.plan('catalog.product.archive', ['a', 'b'])).toBe('will archive 2 products');
	});
});
