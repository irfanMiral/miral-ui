import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deviceStorage } from './person';
import { readPreference, savePreference } from './preferences';
import { onSettings, personalStorage, syncSettings } from './settings';

const preference = (name: string) => readPreference(name, document.cookie);
let stop = () => {};

beforeEach(() => {
	vi.useFakeTimers();
	localStorage.clear();
	for (const part of document.cookie.split(';'))
		document.cookie = `${part.split('=')[0].trim()}=; path=/; max-age=0`;
});
afterEach(() => {
	stop();
	vi.useRealTimers();
});

describe('syncSettings', () => {
	it('brings the choices of the account into this browser, also to values held in memory', () => {
		let zone: string | null = null;
		onSettings(() => (zone = personalStorage.getItem('zone')));
		stop = syncSettings({ 'first:mode': 'dark', zone: 'Asia/Tokyo' }, vi.fn());
		expect(preference('mode')).toBe('dark');
		expect(zone).toBe('Asia/Tokyo');
	});

	it('sends what changed, once, and not what stays on the device', async () => {
		const save = vi.fn().mockResolvedValue(undefined);
		stop = syncSettings({ columns: 'old', zone: 'Asia/Tokyo' }, save);
		personalStorage.setItem('columns', 'a');
		personalStorage.setItem('columns', 'b');
		personalStorage.removeItem('zone');
		savePreference('mode', 'light');
		deviceStorage.setItem('tabs', 'x');
		await vi.advanceTimersByTimeAsync(5000);
		expect(save.mock.calls).toEqual([[{ columns: 'b', zone: '', 'first:mode': 'light' }]]);
	});

	it('sends choices made before the account kept them', async () => {
		const save = vi.fn().mockResolvedValue(undefined);
		deviceStorage.setItem('columns', 'mine');
		stop = syncSettings({}, save);
		expect(personalStorage.getItem('columns')).toBe('mine');
		await vi.advanceTimersByTimeAsync(2000);
		expect(save).toHaveBeenCalledWith({ columns: 'mine' });
	});

	it('keeps a change that did not arrive and sends it with the next page', async () => {
		stop = syncSettings({ columns: 'old' }, vi.fn().mockRejectedValue(new Error('offline')));
		personalStorage.setItem('columns', 'new');
		await vi.advanceTimersByTimeAsync(2000);
		stop();

		const save = vi.fn().mockResolvedValue(undefined);
		stop = syncSettings({ columns: 'old' }, save);
		expect(personalStorage.getItem('columns')).toBe('new');
		await vi.advanceTimersByTimeAsync(2000);
		expect(save).toHaveBeenCalledWith({ columns: 'new' });
	});

	it('sends a change made while another is on its way', async () => {
		let arrive = () => {};
		const save = vi.fn(() => new Promise<void>((done) => (arrive = done)));
		stop = syncSettings({}, save);
		personalStorage.setItem('columns', 'a');
		await vi.advanceTimersByTimeAsync(1500);
		personalStorage.setItem('columns', 'b');
		arrive();
		await vi.advanceTimersByTimeAsync(1500);
		expect(save).toHaveBeenLastCalledWith({ columns: 'b' });
	});
});
