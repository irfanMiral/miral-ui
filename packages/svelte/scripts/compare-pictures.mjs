#!/usr/bin/env node
// Compares two folders of pictures by name, pixel by pixel.
//
//   CHROMIUM_PATH=/usr/bin/chromium node scripts/compare-pictures.mjs <before> <after>

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

/** A channel may differ this much (of 255) before a pixel counts: text edges are never exact. */
const TOLERANCE = 12;

const inPage = async ([a, b, tolerance]) => {
	const load = async (data) => {
		const image = new Image();
		image.src = `data:image/png;base64,${data}`;
		await image.decode();
		const canvas = new OffscreenCanvas(image.width, image.height);
		const context = canvas.getContext('2d');
		context.drawImage(image, 0, 0);
		return context.getImageData(0, 0, image.width, image.height);
	};
	const [one, two] = await Promise.all([load(a), load(b)]);
	if (one.width !== two.width || one.height !== two.height) return { pixels: Infinity };
	let pixels = 0;
	let [left, top, right, bottom] = [Infinity, Infinity, 0, 0];
	for (let i = 0; i < one.data.length; i += 4) {
		const far = [0, 1, 2].some((c) => Math.abs(one.data[i + c] - two.data[i + c]) > tolerance);
		if (!far) continue;
		pixels++;
		const x = (i / 4) % one.width;
		const y = Math.floor(i / 4 / one.width);
		[left, right] = [Math.min(left, x), Math.max(right, x)];
		[top, bottom] = [Math.min(top, y), Math.max(bottom, y)];
	}
	return { pixels, area: `${left},${top} to ${right},${bottom}` };
};

/** Pictures that differ, or exist on one side only. */
export async function differences(browser, before, after) {
	const names = [readdirSync(before), readdirSync(after)].map((all) =>
		all.filter((name) => name.endsWith('.png'))
	);
	const page = await browser.newPage();
	const found = [];
	for (const name of new Set(names.flat())) {
		if (!names[0].includes(name)) found.push(`${name}: new`);
		else if (!names[1].includes(name)) found.push(`${name}: gone`);
		else {
			const [a, b] = [before, after].map((dir) => readFileSync(join(dir, name)));
			if (a.equals(b)) continue;
			const data = [a.toString('base64'), b.toString('base64'), TOLERANCE];
			const { pixels, area } = await page.evaluate(inPage, data);
			if (pixels === Infinity) found.push(`${name}: other size`);
			else if (pixels) found.push(`${name}: ${pixels} pixels, ${area}`);
		}
	}
	await page.close();
	return found;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
	const browser = await chromium.launch({
		executablePath: process.env.CHROMIUM_PATH,
		args: ['--no-sandbox']
	});
	const found = await differences(browser, process.argv[2], process.argv[3]);
	await browser.close();
	console.log(found.join('\n') || 'no differences');
	process.exit(found.length ? 1 : 0);
}
