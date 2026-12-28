#!/usr/bin/env node
// Opens every showcase page and popup, light and dark, and checks two things:
//   1. it looks like its reference picture in pictures/
//   2. inner corners follow outer corners: inner radius = outer radius - gap
//
//   URL=http://localhost:5173 CHROMIUM_PATH=/usr/bin/chromium node scripts/check-look.mjs
//   ... --update   accepts the present look as the new reference
//
// RESOLVE=<address>  where the name in URL really is, for a preview that is not in DNS.

import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { differences } from './compare-pictures.mjs';

const { URL: base = 'http://localhost:5173', CHROMIUM_PATH, RESOLVE } = process.env;
const update = process.argv.includes('--update');
const reference = new URL('../pictures/', import.meta.url).pathname;

const press = async (page, ...keys) => {
	for (const key of keys) await page.keyboard.press(key);
};
const VIEWS = {
	theme: { path: '/' },
	layout: { path: '/layout' },
	actions: { path: '/actions' },
	controls: { path: '/controls' },
	select: {
		path: '/controls',
		open: (page) => page.locator('[data-slot=select-trigger]').first().click()
	},
	overlays: { path: '/overlays' },
	menu: {
		path: '/overlays',
		open: async (page) => {
			await page.getByText('Actions', { exact: true }).click();
			await press(page, 'ArrowDown');
		}
	},
	popover: {
		path: '/overlays',
		open: (page) => page.getByText('Share', { exact: true }).click()
	},
	menubar: {
		path: '/overlays',
		open: async (page) => {
			await page.getByRole('menuitem', { name: 'Go' }).click();
			await press(page, 'ArrowDown');
		}
	},
	palette: { path: '/overlays', open: (page) => press(page, 'Control+k') },
	data: { path: '/data' },
	dashboard: { path: '/dashboard' },
	period: {
		path: '/dashboard',
		open: (page) => page.locator('[data-slot=date-picker-trigger]').first().click()
	},
	entry: { path: '/entry' },
	status: { path: '/status' },
	list: { path: '/list' },
	record: { path: '/record/1' },
	loading: { path: '/loading' },
	tree: { path: '/folder/coffee' }
};

/** Runs in the page. A part counts when it sits closer to a rounded corner than that radius. */
const wrongCorners = () => {
	const isPainted = (e, s) =>
		s.visibility !== 'hidden' &&
		(e.matches('[role^=menuitem], [role=option]') ||
			s.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
			parseFloat(s.borderTopWidth) > 0);
	const name = (e) =>
		e.dataset.slot ?? [...e.classList].find((c) => c.startsWith('miral-')) ?? e.localName;
	const outerOf = (e) => {
		for (let o = e.parentElement; o; o = o.parentElement) {
			const s = getComputedStyle(o);
			if (parseFloat(s.borderTopLeftRadius) > 0 && isPainted(o, s)) return o;
		}
	};
	const wrong = new Set();
	for (const e of document.querySelectorAll('body *')) {
		if (!e.checkVisibility()) continue;
		const s = getComputedStyle(e);
		const r = e.getBoundingClientRect();
		if (!isPainted(e, s) || r.width < 12 || r.height < 12) continue;
		const o = outerOf(e);
		if (!o) continue;
		const t = getComputedStyle(o);
		const q = o.getBoundingClientRect();
		const corners = [
			['TopLeft', r.left - q.left, r.top - q.top],
			['BottomRight', q.right - r.right, q.bottom - r.bottom]
		];
		for (const [corner, dx, dy] of corners) {
			// A radius larger than half the box is drawn as half the box, as on a switch.
			const drawn = (style, box) =>
				Math.min(parseFloat(style[`border${corner}Radius`]), box.height / 2, box.width / 2);
			const outer = drawn(t, q);
			const gap = Math.max(dx, dy);
			if (dx < 0 || dy < 0 || gap >= outer || Math.abs(dx - dy) > 2) continue;
			if (gap <= 1.5 && t.overflow !== 'visible') continue; // clipped by the outer one
			const want = Math.max(0, outer - gap);
			const has = drawn(s, r);
			if (Math.abs(has - want) > 1)
				wrong.add(`${name(e)} in ${name(o)}: radius ${has}px, should be ${want.toFixed(1)}px`);
		}
	}
	return [...wrong];
};

const args = ['--no-sandbox'];
if (RESOLVE) args.push(`--host-resolver-rules=MAP ${new globalThis.URL(base).hostname} ${RESOLVE}`);
const browser = await chromium.launch({ executablePath: CHROMIUM_PATH, args });
const shots = update ? reference : mkdtempSync(join(tmpdir(), 'pictures-'));
if (update) rmSync(reference, { recursive: true, force: true });
mkdirSync(shots, { recursive: true });

const problems = new Set();
for (const mode of ['light', 'dark']) {
	const context = await browser.newContext({
		viewport: { width: 1300, height: 850 },
		colorScheme: mode,
		reducedMotion: 'reduce',
		ignoreHTTPSErrors: !!RESOLVE
	});
	await context.clock.setFixedTime(new Date('2026-01-15T10:00:00Z'));
	await context.addCookies([{ name: 'miral-mode.guest', value: mode, url: base }]);
	const page = await context.newPage();
	page.on('pageerror', (e) => problems.add(`${page.url()} threw: ${e.message}`));
	for (const [name, { path, open }] of Object.entries(VIEWS)) {
		await page.goto(base + path, { waitUntil: 'load' });
		await page.evaluate(() => document.fonts.ready);
		await page.waitForTimeout(1200);
		if (open) await open(page);
		await page.waitForTimeout(400);
		for (const text of await page.evaluate(wrongCorners)) problems.add(text);
		await page.screenshot({
			path: join(shots, `${name}-${mode}.png`),
			animations: 'disabled',
			caret: 'hide'
		});
	}
	await context.close();
}

if (!update) for (const text of await differences(browser, reference, shots)) problems.add(text);
await browser.close();
console.log(
	problems.size
		? `${[...problems].join('\n')}\nPictures: ${shots}`
		: `${Object.keys(VIEWS).length * 2} pictures and all corners right`
);
process.exit(problems.size ? 1 : 0);
