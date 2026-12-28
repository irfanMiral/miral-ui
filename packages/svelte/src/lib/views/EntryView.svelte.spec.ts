import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import EntryView from './EntryView.svelte';

const props = {
	title: 'Sign in',
	fields: [
		{ name: 'email', label: 'Email', type: 'email' as const, autocomplete: 'username' as const },
		{ name: 'password', label: 'Password', type: 'password' as const, minlength: 4 }
	],
	values: { email: 'a@b.co', password: '' },
	errorText: () => 'Wrong password',
	submitLabel: 'Go'
};

describe('EntryView', () => {
	it('starts in the first empty field and sends with Enter', async () => {
		const submit = vi.fn().mockResolvedValue(undefined);
		await render(EntryView, { ...props, submit });
		await expect.element(page.getByLabelText('Password')).toHaveFocus();
		await userEvent.keyboard('secret{Enter}');
		await vi.waitFor(() =>
			expect(submit).toHaveBeenCalledWith({ email: 'a@b.co', password: 'secret' })
		);
	});

	it('shows what went wrong and keeps what was typed', async () => {
		await render(EntryView, { ...props, submit: () => Promise.reject(new Error('no')) });
		await page.getByLabelText('Password').fill('secret');
		await page.getByRole('button', { name: 'Go' }).click();
		await expect.element(page.getByRole('alert')).toHaveTextContent('Wrong password');
		await expect.element(page.getByLabelText('Password')).toHaveValue('secret');
	});

	it('tells the browser what it may fill in, and never sends a password in an address', async () => {
		const { container } = await render(EntryView, { ...props, submit: vi.fn() });
		await expect.element(page.getByLabelText('Email')).toHaveAttribute('autocomplete', 'username');
		expect(container.querySelector('form')?.method).toBe('post');
	});

	it('leaves only the ways on once it is done', async () => {
		await render(EntryView, {
			...props,
			submit: vi.fn(),
			done: 'All set',
			links: [{ href: '/login', label: 'Sign in now' }]
		});
		await expect.element(page.getByText('All set')).toBeVisible();
		await expect.element(page.getByRole('link', { name: 'Sign in now' })).toBeVisible();
		await expect.element(page.getByRole('button')).not.toBeInTheDocument();
	});
});

it('shows an address that is already known without letting it change', async () => {
	const [email, password] = props.fields;
	await render(EntryView, {
		...props,
		fields: [{ ...email, readonly: true }, password],
		values: { email: 'a@b.co', password: '' },
		submit: () => Promise.resolve()
	});
	await expect.element(page.getByLabelText('Email')).toHaveAttribute('readonly');
	await expect.element(page.getByLabelText('Password')).toHaveFocus();
});
