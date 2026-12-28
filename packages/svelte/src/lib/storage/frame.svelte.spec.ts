import { expect, it } from 'vitest';
import { FRAME, frameStorage, savedShare, sideWidth, windowKeys } from './window';

it('saves the right panel folded and remembers its width', () => {
	const key = windowKeys('frame-test').sidebar;
	const storage = frameStorage('frame-test');
	expect(sideWidth('frame-test')).toBe('440px');
	storage.setItem(key, JSON.stringify({ [FRAME]: [15, 50, 35] }));
	const raw = storage.getItem(key) ?? undefined;
	expect([0, 1, 2].map((at) => savedShare(raw, FRAME, at))).toEqual([15, 85, 0]);
	storage.setItem(key, JSON.stringify({ [FRAME]: [15, 85, 0] }));
	expect(sideWidth('frame-test')).toBe('35%');
});
