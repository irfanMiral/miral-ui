import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import Button from './Button.svelte';

const label = createRawSnippet(() => ({ render: () => '<span>Save</span>' }));

describe('Button', () => {
	it('renders a button with its label', async () => {
		await render(Button, { children: label });
		await expect.element(page.getByRole('button', { name: 'Save' })).toBeInTheDocument();
	});

	it('is disabled and busy while loading', async () => {
		await render(Button, { children: label, loading: true });
		const button = page.getByRole('button', { name: /Save/ });
		await expect.element(button).toBeDisabled();
		await expect.element(button).toHaveAttribute('aria-busy', 'true');
		await expect.element(page.getByRole('status')).toBeInTheDocument();
	});

	it('renders a link when href is given', async () => {
		await render(Button, { children: label, href: '/orders' });
		await expect
			.element(page.getByRole('link', { name: 'Save' }))
			.toHaveAttribute('href', '/orders');
	});

	it('does not render a clickable link when disabled', async () => {
		await render(Button, { children: label, href: '/orders', disabled: true });
		await expect.element(page.getByRole('link')).not.toBeInTheDocument();
		await expect.element(page.getByRole('button', { name: 'Save' })).toBeDisabled();
	});
});
