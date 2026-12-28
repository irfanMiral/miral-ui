import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Preloader } from './preloader';
import { Supervisor } from './supervisor.svelte';
import { ViewLoader } from './view-loader';
import { ViewRegistry, type ViewDefinition } from './views';

const page = {} as Awaited<ReturnType<ViewDefinition['component']>>;

function setup(component = vi.fn(() => Promise.resolve(page))) {
	const views = new ViewRegistry();
	const prepare = vi.fn();
	views.register({ type: 'order', pattern: '/orders/:id', title: () => '', component, prepare });
	views.register({ type: 'orders', pattern: '/orders', title: () => '', component });
	const supervisor = new Supervisor();
	return {
		prepare,
		component,
		supervisor,
		preloader: new Preloader(views, new ViewLoader(supervisor))
	};
}

describe('Preloader', () => {
	beforeEach(() => void vi.useFakeTimers());
	afterEach(() => void vi.useRealTimers());

	it('asks for the data of the row the pointer rests on, not of those it crossed', () => {
		const t = setup();
		t.preloader.point('/orders/1');
		vi.advanceTimersByTime(20);
		t.preloader.point('/orders/2');
		vi.advanceTimersByTime(200);
		expect(t.prepare).toHaveBeenCalledTimes(1);
		expect(t.prepare).toHaveBeenCalledWith({ id: '2' }, expect.anything());
	});

	it('fetches the code of every page while idle, past one that fails', async () => {
		const t = setup(vi.fn(() => Promise.reject(new Error('gone'))));
		const failed = vi.spyOn(t.supervisor, 'fail');
		t.preloader.whenIdle();
		await vi.advanceTimersByTimeAsync(1000);
		expect(t.component).toHaveBeenCalledTimes(2);
		expect(failed).not.toHaveBeenCalled();
	});

	it('stops when it is told to', async () => {
		const t = setup();
		t.preloader.whenIdle()();
		await vi.advanceTimersByTimeAsync(1000);
		expect(t.component).not.toHaveBeenCalled();
	});
});
