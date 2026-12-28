import { describe, expect, it } from 'vitest';
import { editsOf, rebase } from './form-values';

describe('form values', () => {
	const saved = { name: 'Ada', phone: '1' };

	it('keeps only what was changed', () => {
		expect(editsOf({ name: 'Ada', phone: '2' }, saved)).toEqual({ phone: '2' });
	});

	it('puts newer saved values under the edits', () => {
		expect(rebase({ name: 'Ada', phone: '2' }, saved, { name: 'Ada L.', phone: '3' })).toEqual({
			name: 'Ada L.',
			phone: '2'
		});
	});

	it('takes the newer values as they are without edits', () => {
		expect(rebase(saved, saved, { name: 'B', phone: '' })).toEqual({ name: 'B', phone: '' });
	});
});
