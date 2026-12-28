import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Avatar from './Avatar.svelte';
import Combobox from './Combobox.svelte';
import Pagination from './Pagination.svelte';

const fruit = [
	{ value: 'apple', label: 'Apple' },
	{ value: 'banana', label: 'Banana' },
	{ value: 'cherry', label: 'Cherry' }
];

describe('Pagination', () => {
	it('marks the current page and goes to another on click', async () => {
		await render(Pagination, { page: 1, pageCount: 5, 'aria-label': 'Orders pages' });
		await expect
			.element(page.getByRole('button', { name: '1' }))
			.toHaveAttribute('aria-current', 'page');
		await page.getByRole('button', { name: '3' }).click();
		await expect
			.element(page.getByRole('button', { name: '3' }))
			.toHaveAttribute('aria-current', 'page');
	});

	it('steps with Next and stops Previous at the first page', async () => {
		await render(Pagination, { page: 1, pageCount: 3 });
		await expect
			.element(page.getByRole('button', { name: 'Previous' }))
			.toHaveAttribute('aria-disabled', 'true');
		await page.getByRole('button', { name: 'Next' }).click();
		await expect
			.element(page.getByRole('button', { name: '2' }))
			.toHaveAttribute('aria-current', 'page');
	});
});

describe('Combobox', () => {
	it('filters while typing and picks an option', async () => {
		await render(Combobox, { items: fruit, value: '', 'aria-label': 'Fruit' });
		const input = page.getByRole('combobox', { name: 'Fruit' });
		await input.click();
		await userEvent.keyboard('ban');
		await expect.element(page.getByRole('option', { name: 'Banana' })).toBeVisible();
		await expect.element(page.getByRole('option', { name: 'Apple' })).not.toBeInTheDocument();
		await page.getByRole('option', { name: 'Banana' }).click();
		await expect.element(input).toHaveValue('Banana');
	});
});

describe('Avatar', () => {
	it('shows initials and the full name for screen readers when there is no image', async () => {
		await render(Avatar, { name: 'Kemal Kaya' });
		await expect.element(page.getByText('KK')).toBeInTheDocument();
		await expect.element(page.getByText('Kemal Kaya')).toBeInTheDocument();
	});
});
