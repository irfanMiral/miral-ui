import { describe, expect, it } from 'vitest';
import { kindFromAccept } from './file-format';

describe('kindFromAccept', () => {
	it('returns the kind when every token belongs to one media kind', () => {
		expect(kindFromAccept('image/*')).toBe('image');
		expect(kindFromAccept('image/png, image/jpeg, image/webp')).toBe('image');
		expect(kindFromAccept('video/*')).toBe('video');
		expect(kindFromAccept('audio/mpeg, audio/ogg')).toBe('audio');
	});

	it('returns undefined for empty, mixed or extension-based accept strings', () => {
		expect(kindFromAccept(undefined)).toBeUndefined();
		expect(kindFromAccept('')).toBeUndefined();
		expect(kindFromAccept('*/*')).toBeUndefined();
		expect(kindFromAccept('image/*,.pdf,.zip')).toBeUndefined();
		expect(kindFromAccept('image/*,video/*')).toBeUndefined();
	});
});
