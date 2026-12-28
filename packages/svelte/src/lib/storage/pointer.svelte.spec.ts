import { beforeEach, describe, expect, it } from 'vitest';
import { owned } from './person';

const load = (page: string) =>
	import(/* @vite-ignore */ `./pointer.svelte.ts?${page}`) as Promise<
		typeof import('./pointer.svelte')
	>;
const use = (pointerType: string) =>
	document.body.dispatchEvent(new PointerEvent('pointerover', { pointerType, bubbles: true }));

describe('what is used to point', () => {
	beforeEach(() => localStorage.removeItem(owned('miral-pointer')));

	it('follows what was used last, whatever the computer says it has', async () => {
		const pointer = await load('used');
		pointer.watchPointer();
		use('touch');
		expect(pointer.canHover()).toBe(false);
		use('mouse');
		expect(pointer.canHover()).toBe(true);
	});

	it('knows it from the start on the next page', async () => {
		localStorage.setItem(owned('miral-pointer'), 'touch');
		expect((await load('next')).canHover()).toBe(false);
	});
});
