import { describe, expect, it } from 'vitest';
import { Workbench, defineModule } from './workbench.svelte';

const view = (type: string) => ({
	type,
	pattern: `/${type}`,
	title: () => type,
	component: async () => ({ default: (() => {}) as never })
});

const bench = () => new Workbench('test', () => {}, false);

describe('module supervisor', () => {
	it('keeps a module off without its licence, and nothing of it registers', () => {
		const wb = bench();
		wb.gate = { licensed: (l) => l !== 'booking', can: () => true };
		wb.use(
			defineModule({ id: 'rooms', requires: { licence: 'booking' }, views: [view('rooms.list')] })
		);
		expect(wb.views.resolve('/rooms.list')).toBeNull();
		expect(wb.supervisor.status('rooms')).toMatchObject({ state: 'off', why: 'licence' });
	});

	it('keeps a module off without the permission', () => {
		const wb = bench();
		wb.gate = { licensed: () => true, can: () => false };
		wb.use(
			defineModule({ id: 'pay', requires: { permission: 'pay.read' }, views: [view('pay.list')] })
		);
		expect(wb.supervisor.status('pay')?.why).toBe('permission');
	});

	it('runs a module that meets its requirements', () => {
		const wb = bench();
		wb.use(defineModule({ id: 'crm', requires: { licence: 'crm' }, views: [view('crm.list')] }));
		expect(wb.views.resolve('/crm.list')).not.toBeNull();
		expect(wb.supervisor.status('crm')?.state).toBe('active');
		expect(wb.supervisor.ownerOf('crm.list')).toBe('crm');
	});

	it('counts errors per module and reports the unhealthy ones first', () => {
		const wb = bench();
		wb.use(defineModule({ id: 'a', views: [view('a.list')] }));
		wb.use(defineModule({ id: 'b', views: [view('b.list')] }));
		expect(wb.supervisor.health).toBe('ok');
		wb.supervisor.fail('b.list', new Error('boom'));
		expect(wb.supervisor.status('b')).toMatchObject({
			errors: 1,
			lastError: 'boom',
			health: 'degraded'
		});
		expect(wb.supervisor.report()[0].id).toBe('b');
		expect(wb.supervisor.health).toBe('degraded');
		for (let i = 0; i < 4; i++) wb.supervisor.fail('b.list', 'x');
		expect(wb.supervisor.health).toBe('failed');
	});

	it('records the slowest load and forgets a module that is removed', () => {
		const wb = bench();
		wb.use(defineModule({ id: 'a', views: [view('a.list')] }));
		wb.supervisor.loaded('a.list', 120.4);
		wb.supervisor.loaded('a.list', 80);
		expect(wb.supervisor.status('a')?.slowest).toBe(120);
		wb.unuse('a');
		expect(wb.supervisor.status('a')).toBeUndefined();
	});

	it('lets people read but not change a page whose module has a write permission', () => {
		const wb = bench();
		wb.gate = { licensed: () => true, can: (p) => p === 'crm.read' };
		wb.use(
			defineModule({
				id: 'crm',
				requires: { permission: 'crm.read', write: 'crm.write' },
				views: [view('crm.list')]
			})
		);
		wb.tabs.open('/crm.list', { title: 'CRM' });
		const id = wb.tabs.active!.id;
		expect(wb.mayWrite(id)).toBe(false);
		wb.gate = { licensed: () => true, can: () => true };
		expect(wb.mayWrite(id)).toBe(true);
	});
});
