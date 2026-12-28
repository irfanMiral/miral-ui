import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import FieldHarness from './FieldHarness.svelte';

describe('Field with Input', () => {
	it('connects the label to the control', async () => {
		await render(FieldHarness, { label: 'Name' });
		await expect.element(page.getByLabelText('Name')).toBeInTheDocument();
	});

	it('announces the error and marks the control invalid', async () => {
		await render(FieldHarness, { label: 'Name', error: 'Required', hint: 'Shown on invoices' });
		const input = page.getByLabelText('Name');
		await expect.element(input).toHaveAttribute('aria-invalid', 'true');
		await expect.element(page.getByText('Required')).toBeVisible();
		const ids = (input.element().getAttribute('aria-describedby') ?? '').split(' ');
		const text = ids.map((id) => document.getElementById(id)?.textContent ?? '').join(' ');
		expect(ids).toHaveLength(2);
		expect(text).toContain('Required');
		expect(text).toContain('Shown on invoices');
	});

	it('marks required fields for assistive technology and native validation', async () => {
		await render(FieldHarness, { label: 'Name', required: true });
		await expect.element(page.getByLabelText(/Name/)).toBeRequired();
	});
});
