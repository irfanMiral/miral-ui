import { describe, expect, it } from 'vitest';
import { ActionRunner } from './actions';
import { EntityRegistry, defineEntity } from './entities';
import { execute, type TerminalContext } from './terminal';

const registry = new EntityRegistry();
registry.register(
	defineEntity({
		name: 'catalog.product',
		label: 'p',
		weight: 'heavy',
		licence: 'catalog',
		fields: {
			id: { type: 'text', readonly: true },
			name: { type: 'text', identity: true, list: true },
			status: { type: 'enum', values: ['live', 'draft'], list: true }
		}
	})
);

const products = [
	{ id: '1', name: 'Tea', status: 'live' },
	{ id: '2', name: 'Cake', status: 'draft' },
	{ id: '3', name: 'Pie', status: 'draft' }
];

function setup(can = true) {
	const archived: string[][] = [];
	const actions = new ActionRunner({
		can: () => can,
		online: () => true,
		ask: async () => true,
		notifyDone: () => {},
		audit: () => {},
		enqueue: () => {}
	});
	actions.register<string[]>({
		id: 'catalog.product.archive',
		entity: 'catalog.product',
		confirm: 'undo',
		permission: 'p',
		offline: 'online-only',
		plan: (ids) => `archive ${ids.length}`,
		run: async (ids) => void archived.push(ids)
	});
	const ctx: TerminalContext = {
		registry,
		actions,
		load: async () => products,
		t: {
			plan: (what, n) => `will ${what} (${n})`,
			needApply: 'add --apply',
			nothing: 'nothing matches',
			unknownCommand: 'unknown command',
			refused: 'refused',
			done: (n) => `done ${n}`,
			failed: 'failed',
			cancelled: 'cancelled',
			queued: 'queued'
		}
	};
	return { ctx, archived };
}

describe('terminal', () => {
	it('selects and reports the true total when the limit cuts', async () => {
		const { ctx } = setup();
		const r = await execute("select name from catalog.product where status = 'draft' limit 1", ctx);
		expect(r).toMatchObject({
			kind: 'table',
			total: 2,
			truncated: true,
			rows: [{ name: 'Cake' }]
		});
	});

	it('shows a caret under a syntax mistake', async () => {
		const { ctx } = setup();
		const r = await execute('select name from', ctx);
		expect(r).toMatchObject({ kind: 'text', tone: 'error' });
		const bad = await execute('select name from catalog.product where @', ctx);
		expect((bad as { lines: string[] }).lines[2]).toMatch(/^ +\^$/);
	});

	it('a write prints its plan and does nothing without --apply', async () => {
		const { ctx, archived } = setup();
		const r = await execute("do catalog.product.archive where status = 'draft'", ctx);
		expect(r).toEqual({ kind: 'text', tone: 'info', lines: ['will archive 2 (2)', 'add --apply'] });
		expect(archived).toEqual([]);
	});

	it('--apply runs it with the matched ids', async () => {
		const { ctx, archived } = setup();
		const r = await execute("do catalog.product.archive where status = 'draft' --apply", ctx);
		expect(r).toMatchObject({ tone: 'success', lines: ['done 2'] });
		expect(archived).toEqual([['2', '3']]);
	});

	it('reports a refusal, nothing matched, and an unknown command', async () => {
		const denied = setup(false);
		expect(await execute('do catalog.product.archive --apply', denied.ctx)).toMatchObject({
			tone: 'error',
			lines: ['refused']
		});
		expect(denied.archived).toEqual([]);
		const { ctx } = setup();
		expect(
			await execute("do catalog.product.archive where name = 'zzz' --apply", ctx)
		).toMatchObject({ lines: ['nothing matches'] });
		expect(await execute('do no.such.thing', ctx)).toMatchObject({ tone: 'error' });
	});
});
