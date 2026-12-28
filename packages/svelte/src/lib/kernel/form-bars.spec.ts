import { describe, expect, it, vi } from 'vitest';
import { FormBars, type FormBar } from './form-bars.svelte';

const bar = (name: string, over: Partial<FormBar> = {}): FormBar => ({
	dirty: true,
	saving: false,
	saveLabel: 'Save',
	cancelLabel: 'Discard',
	name,
	failure: '',
	save: vi.fn(async () => true),
	cancel: vi.fn(),
	focus: vi.fn(),
	...over
});

describe('the forms of a tab', () => {
	it('saves only the forms with changes, one after the other', async () => {
		const forms = new FormBars();
		const a = bar('A');
		const b = bar('B', { dirty: false });
		const c = bar('C');
		forms.add('t', a);
		forms.add('t', b);
		forms.add('t', c);
		expect(await forms.of('t')?.save()).toBe('');
		expect(a.save).toHaveBeenCalledOnce();
		expect(b.save).not.toHaveBeenCalled();
		expect(c.save).toHaveBeenCalledOnce();
	});

	it('keeps saving after one fails, names it and takes the focus there', async () => {
		const forms = new FormBars();
		const bad = bar('Prices', { failure: 'Too low', save: vi.fn(async () => false) });
		const good = bar('Texts');
		forms.add('t', bad);
		forms.add('t', good);
		expect(await forms.of('t')?.save()).toBe('Prices: Too low');
		expect(good.save).toHaveBeenCalledOnce();
		expect(bad.focus).toHaveBeenCalledOnce();
	});

	it('discards the forms with changes, and stops knowing a form that is removed', () => {
		const forms = new FormBars();
		const a = bar('A');
		const off = forms.add('t', a);
		forms.of('t')?.cancel();
		expect(a.cancel).toHaveBeenCalledOnce();
		off();
		expect(forms.of('t')).toBeUndefined();
	});
});
