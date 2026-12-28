import { describe, expect, it } from 'vitest';
import { newerPreferences } from './settings';

describe('newerPreferences', () => {
	const settings = { 'first:miral-mode': 'dark', 'miral-columns:/orders': '["note"]' };

	it('lists the cookies this browser lacks, named for the person', () => {
		expect(newerPreferences(settings, 'miral-person=ada; miral-mode.bob=dark')).toEqual([
			{ setting: 'miral-mode', name: 'miral-mode.ada', value: 'dark' }
		]);
	});

	it('leaves the same value, and one that is still on its way to the account', () => {
		expect(newerPreferences(settings, 'miral-person=ada; miral-mode.ada=dark')).toEqual([]);
		const changedHere =
			'miral-person=ada; miral-mode.ada=light; miral-unsent.ada=first%3Amiral-mode';
		expect(newerPreferences(settings, changedHere)).toEqual([]);
	});

	it('takes a choice back only when there is one', () => {
		const back = { 'first:miral-mode': '' };
		expect(newerPreferences(back, 'miral-person=ada')).toEqual([]);
		expect(newerPreferences(back, 'miral-person=ada; miral-mode.ada=dark')).toHaveLength(1);
	});
});
