import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import FormHarness from './FormHarness.svelte';
import TabbedFormHarness from './TabbedFormHarness.svelte';
import { clearDrafts } from '../storage/drafts';
import '../styles/styles.css';

describe('FormView alternative', () => {
	it('sends the values the other way, and counts the form as saved', async () => {
		const onsubmit = vi.fn();
		const draft = vi.fn();
		await render(FormHarness, { onsubmit, draft });
		await page.getByLabelText(/Name/).fill('Northwind');
		await page.getByRole('button', { name: 'Draft' }).click();
		await vi.waitFor(() => expect(draft).toHaveBeenCalledTimes(1));
		expect(draft.mock.calls[0][0]).toMatchObject({ name: 'Northwind' });
		expect(onsubmit).not.toHaveBeenCalled();
		await expect.element(page.getByRole('button', { name: 'Draft' })).toBeDisabled();
	});

	it('still saves the main way, with Ctrl+S', async () => {
		const onsubmit = vi.fn();
		const draft = vi.fn();
		await render(FormHarness, { onsubmit, draft });
		await page.getByLabelText(/Name/).fill('Northwind');
		await userEvent.keyboard('{Control>}s{/Control}');
		await vi.waitFor(() => expect(onsubmit).toHaveBeenCalledTimes(1));
		expect(draft).not.toHaveBeenCalled();
	});

	it('asks for the same fields, and says what was refused', async () => {
		const draft = vi.fn();
		await render(FormHarness, { draft });
		await page.getByRole('button', { name: 'Draft' }).click({ force: true });
		expect(draft).not.toHaveBeenCalled();
		await render(FormHarness, { draft, draftFails: true });
		await page.getByLabelText(/Name/).last().fill('Northwind');
		await page.getByRole('button', { name: 'Draft' }).last().click();
		await expect.element(page.getByText('Could not save')).toBeInTheDocument();
	});
});

describe('FormView keyboard', () => {
	it('tabs through the fields in order and submits with Enter', async () => {
		const onsubmit = vi.fn();
		await render(FormHarness, { onsubmit });
		await page.getByLabelText(/Name/).click();
		await userEvent.keyboard('Northwind');
		await userEvent.tab();
		await expect.element(page.getByLabelText('Email')).toHaveFocus();
		await userEvent.keyboard('a@b.co{Enter}');
		await vi.waitFor(() => expect(onsubmit).toHaveBeenCalledTimes(1));
		expect(onsubmit.mock.calls[0][0]).toMatchObject({ name: 'Northwind', email: 'a@b.co' });
	});

	it('keeps a switch as true or false', async () => {
		const onsubmit = vi.fn();
		await render(FormHarness, { onsubmit });
		await page.getByLabelText(/Name/).fill('Northwind');
		await page.getByRole('switch', { name: 'Newsletter' }).click();
		await userEvent.keyboard('{Control>}s{/Control}');
		await vi.waitFor(() => expect(onsubmit).toHaveBeenCalledTimes(1));
		expect(onsubmit.mock.calls[0][0]).toMatchObject({ news: 'true' });
	});

	it('saves with Ctrl+S from inside a field', async () => {
		const onsubmit = vi.fn();
		await render(FormHarness, { onsubmit });
		await page.getByLabelText(/Name/).fill('Northwind');
		await userEvent.keyboard('{Control>}s{/Control}');
		await vi.waitFor(() => expect(onsubmit).toHaveBeenCalledTimes(1));
	});

	it('offers unsaved values in a fresh form, which itself shows what is saved', async () => {
		await clearDrafts();
		const first = await render(FormHarness, { drafts: true });
		await page.getByLabelText(/Name/).fill('Half typed');
		await new Promise((r) => setTimeout(r, 700));
		await first.unmount();
		await render(FormHarness, { drafts: true });
		await expect.element(page.getByText('Draft found')).toBeVisible();
		await expect.element(page.getByLabelText(/Name/)).toHaveValue('');
		await page.getByRole('button', { name: 'Restore draft' }).click();
		await expect.element(page.getByLabelText(/Name/)).toHaveValue('Half typed');
		await expect.element(page.getByText('Draft found')).not.toBeInTheDocument();
		await clearDrafts();
	});

	it('checks a value while it is typed, and takes the one it suggests', async () => {
		await render(FormHarness, {});
		await page.getByLabelText(/Name/).fill('tea');
		await expect.element(page.getByText('Free: tea')).toBeVisible();
		await page.getByLabelText('Address').fill('taken');
		await page.getByRole('button', { name: 'Use taken-2' }).click();
		await expect.element(page.getByLabelText('Address')).toHaveValue('taken-2');
		await expect.element(page.getByText('Free: taken-2')).toBeVisible();
	});

	it('shows a check that only says something without the colour of good or bad', async () => {
		await render(FormHarness, {});
		await page.getByLabelText('Address').fill('known');
		await expect.element(page.getByText('Seen before')).toHaveClass('text-muted-foreground');
	});

	it('has a button under a field for what the field lacks, and sends nothing', async () => {
		const onaction = vi.fn();
		const onsubmit = vi.fn();
		await render(FormHarness, { onaction, onsubmit });
		await page.getByRole('button', { name: 'New address' }).click();
		expect(onaction).toHaveBeenCalledTimes(1);
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('keeps a folded group closed, names its fields, and opens it for a wrong one', async () => {
		const onsubmit = vi.fn();
		await render(FormHarness, { folds: true, onsubmit });
		await expect.element(page.getByText('Code, Weight')).toBeVisible();
		await expect.element(page.getByLabelText('Weight')).not.toBeVisible();
		await page.getByLabelText(/Name/).fill('Northwind');
		await page.getByRole('button', { name: 'Save' }).click();
		await expect.element(page.getByLabelText(/Code/)).toHaveFocus();
		expect(onsubmit).not.toHaveBeenCalled();
		await userEvent.keyboard('A1{Enter}');
		await vi.waitFor(() => expect(onsubmit).toHaveBeenCalledTimes(1));
	});

	it('puts the extra content under the group it is asked to', async () => {
		await render(FormHarness, { folds: true, lines: true });
		const line = page.getByLabelText('Line').element();
		const later = page.getByText('Rarely').element();
		expect(line.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
	});

	it('fills other fields from a choice, but not over what was typed', async () => {
		await render(FormHarness, {});
		const pick = async (from: string, to: string) => {
			await page.getByRole('combobox', { name: 'Plan' }).click();
			await page.getByRole('option', { name: to }).click();
			await expect
				.element(page.getByRole('combobox', { name: 'Plan' }))
				.not.toHaveTextContent(from);
		};
		await pick('Basic', 'Pro');
		await expect.element(page.getByLabelText('Address')).toHaveValue('pro.example');
		await pick('Pro', 'Team');
		await expect.element(page.getByLabelText('Address')).toHaveValue('team.example');
		await page.getByLabelText('Address').fill('mine');
		await pick('Team', 'Pro');
		await expect.element(page.getByLabelText('Address')).toHaveValue('mine');
	});

	it('shows a field only while the others call for it', async () => {
		await render(FormHarness, {});
		await expect.element(page.getByLabelText('Email')).toBeVisible();
		await expect.element(page.getByLabelText('Seats')).not.toBeInTheDocument();
		await page.getByRole('combobox', { name: 'Plan' }).click();
		await page.getByRole('option', { name: 'Pro' }).click();
		await expect.element(page.getByLabelText('Seats')).toBeVisible();
	});

	it('gives its values to the content below, and takes the changes there back on Cancel', async () => {
		await render(FormHarness, { lines: true });
		await expect.element(page.getByText('plan basic')).toBeVisible();
		await page.getByRole('combobox', { name: 'Plan' }).click();
		await page.getByRole('option', { name: 'Pro' }).click();
		await expect.element(page.getByText('plan pro')).toBeVisible();
		await page.getByLabelText('Line').fill('Tea');
		await page.getByRole('button', { name: 'Bar cancel' }).click();
		await expect.element(page.getByLabelText('Line')).toHaveValue('');
		await expect.element(page.getByText('dirty false')).toBeInTheDocument();
	});

	it('does not submit while a required field is empty', async () => {
		const onsubmit = vi.fn();
		await render(FormHarness, { onsubmit });
		await page.getByLabelText('Email').click();
		await userEvent.keyboard('a@b.co{Enter}');
		await new Promise((r) => setTimeout(r, 150));
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('marks the tab dirty after an edit', async () => {
		await render(FormHarness);
		await expect.element(page.getByText('dirty false')).toBeInTheDocument();
		await page.getByLabelText(/Name/).fill('x');
		await expect.element(page.getByText('dirty true')).toBeInTheDocument();
	});

	it('shows a failed save as an alert and keeps the values', async () => {
		await render(FormHarness, { fail: true });
		await page.getByLabelText(/Name/).fill('Northwind');
		await userEvent.keyboard('{Enter}');
		await expect.element(page.getByRole('alert')).toHaveTextContent('Could not save');
		await expect.element(page.getByLabelText(/Name/)).toHaveValue('Northwind');
	});

	it('puts the side groups in the narrow column with the side extra at its foot', async () => {
		await render(FormHarness, { folds: true, beside: true });
		const wide = document.querySelector('.miral-formwide') as HTMLElement;
		const [main, side] = Array.from(wide.children);
		expect(main.textContent).toContain('Name');
		expect(main.textContent).not.toContain('Weight');
		expect(side.textContent).toContain('Weight');
		expect(side.lastElementChild?.textContent).toBe('Foot of the side');
	});

	it('puts the extra content in the wide column when asked', async () => {
		await render(FormHarness, { folds: true, beside: true, lines: true, wideLines: true });
		const wide = document.querySelector('.miral-formwide') as HTMLElement;
		const [main, side] = Array.from(wide.children);
		expect(main.textContent).toContain('Line');
		expect(side.textContent).not.toContain('Line');
	});

	it('puts the side head first in the narrow column, and after the first card where they stack', async () => {
		await page.viewport(1400, 900);
		await render(FormHarness, { folds: true, beside: true, head: true });
		const wide = document.querySelector('.miral-formwide') as HTMLElement;
		const [main, side] = Array.from(wide.children);
		expect(side.firstElementChild?.textContent).toBe('Head of the side');
		const head = side.firstElementChild as HTMLElement;
		await page.viewport(600, 900);
		const first = main.firstElementChild as HTMLElement;
		const second = main.children[1] as HTMLElement | undefined;
		expect(head.getBoundingClientRect().top).toBeGreaterThanOrEqual(
			first.getBoundingClientRect().bottom - 1
		);
		if (second)
			expect(head.getBoundingClientRect().bottom).toBeLessThanOrEqual(
				second.getBoundingClientRect().top + 1
			);
		await page.viewport(1400, 900);
	});

	it('keeps the tabbed cards and the side card apart at every width', async () => {
		const widths = [
			{ view: [390, 844], width: '390px' },
			{ view: [1100, 900], width: '1000px' },
			{ view: [1440, 900], width: '1300px' },
			{ view: [1920, 1080], width: '1800px' }
		] as const;
		for (const one of widths) {
			await page.viewport(one.view[0], one.view[1]);
			const view = await render(TabbedFormHarness, { width: one.width, rows: 60 });
			const wide = document.querySelector('.miral-formwide') as HTMLElement;
			const [main, side] = Array.from(wide.children);
			const mainCard = main.querySelector('.miral-panes') as HTMLElement;
			const sideCard = side.querySelector('.miral-panes') as HTMLElement;
			const mainContent = mainCard.querySelector('.miral-panebody > div') as HTMLElement;
			const mainRect = mainCard.getBoundingClientRect();
			const sideRect = sideCard.getBoundingClientRect();
			const contentRect = mainContent.getBoundingClientRect();
			if (sideRect.top > mainRect.top + 1) {
				expect(mainRect.bottom).toBeLessThanOrEqual(sideRect.top + 1);
				expect(contentRect.bottom).toBeLessThanOrEqual(sideRect.top + 1);
			} else {
				expect(mainRect.right).toBeLessThanOrEqual(sideRect.left + 1);
				expect(Math.abs(mainRect.top - sideRect.top)).toBeLessThanOrEqual(1);
			}
			await view.unmount();
		}
		await page.viewport(1400, 900);
	});
});
