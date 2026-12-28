import { describe, expect, it } from 'vitest';
import { asDensity, asTheme, readPreference } from './preferences';

describe('preferences', () => {
	it('gives each person their own choice, and a guest nothing of theirs', () => {
		const cookies = 'miral-mode.ada=dark; miral-mode.bob=light; miral-mode=dark';
		expect(readPreference('miral-mode', `${cookies}; miral-person=ada`)).toBe('dark');
		expect(readPreference('miral-mode', `${cookies}; miral-person=bob`)).toBe('light');
		expect(readPreference('miral-mode', cookies)).toBeUndefined();
		expect(readPreference('miral-mode', null)).toBeUndefined();
	});

	it('follows the system unless light or dark was chosen', () => {
		expect(asTheme('dark')).toBe('dark');
		expect(asTheme('auto')).toBe('auto');
		expect(asTheme('<script>')).toBe('dark');
		expect(asTheme(undefined)).toBe('dark');
	});
});

describe('asDensity', () => {
	it("takes a saved density, and the app's own for anything else", () => {
		expect(asDensity('touch')).toBe('touch');
		expect(asDensity(undefined)).toBe('compact');
		expect(asDensity('<script>', 'comfortable')).toBe('comfortable');
	});
});
