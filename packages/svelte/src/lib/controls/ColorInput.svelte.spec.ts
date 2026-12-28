import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ColorInput from './ColorInput.svelte';

describe('ColorInput', () => {
	it('takes a typed colour in every way people write one', async () => {
		const onValueChange = vi.fn();
		await render(ColorInput, { pickLabel: 'Pick', onValueChange });
		const field = page.getByRole('textbox').last();
		await field.fill('1F6FEB');
		await userEvent.keyboard('{Tab}');
		expect(onValueChange).toHaveBeenLastCalledWith('#1f6feb');
		await field.fill('#0a5');
		await userEvent.keyboard('{Tab}');
		expect(onValueChange).toHaveBeenLastCalledWith('#00aa55');
		await field.fill('');
		await userEvent.keyboard('{Tab}');
		expect(onValueChange).toHaveBeenLastCalledWith('');
	});

	it('shows the colour on its button', async () => {
		await render(ColorInput, { pickLabel: 'Pick', value: '#1f6feb' });
		await expect.element(page.getByLabelText('Pick')).toHaveValue('#1f6feb');
	});
});
