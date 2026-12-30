import { page } from 'vitest/browser';
import { afterEach, describe, expect, it } from 'vitest';
import { appearance } from './appearance.svelte';
import { owned } from './person';
import { DENSITY } from './preferences';

const cookie = owned(DENSITY);

afterEach(async () => {
	document.cookie = `${cookie}=; path=/; max-age=0`;
	document.cookie = `${owned(DENSITY, 'ada')}=; path=/; max-age=0`;
	await page.viewport(1200, 800);
	appearance.read();
});

describe('the look on a phone', () => {
	it('draws touch density without changing the saved density', async () => {
		document.cookie = `${cookie}=comfortable; path=/`;
		await page.viewport(390, 800);
		appearance.read();
		expect(appearance.density).toBe('comfortable');
		expect(document.documentElement.dataset.density).toBe('touch');
		expect(document.cookie).toContain(`${cookie}=comfortable`);

		await page.viewport(1200, 800);
		appearance.read();
		expect(document.documentElement.dataset.density).toBe('comfortable');
	});

	it('leaves the choice a person makes on a desktop in force', async () => {
		await page.viewport(1200, 800);
		appearance.density = 'compact';
		expect(document.cookie).toContain(`${cookie}=compact`);
		expect(document.documentElement.dataset.density).toBe('compact');
	});
});
