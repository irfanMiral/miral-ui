#!/usr/bin/env node
// Ground rules of the source that a type check cannot see.

import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (file) => readFileSync(root + file, 'utf8');
const problems = [];

// Lowest first. A file may import from its own layer and the ones below, never from above: the shell
// uses the kernel, the kernel does not know the shell.
const LAYERS = ['utils', 'theme', 'storage', 'components', 'controls', 'kernel', 'views', 'shell'];
for (const file of globSync('src/lib/*/**/*.{svelte,ts}', { cwd: root })) {
	if (/\.(spec|test)\.ts$|Harness\.svelte$/.test(file)) continue;
	const own = file.split('/')[2];
	for (const [, target] of read(file).matchAll(/(?:from|import\()\s*['"]\.\.\/(\w+)\//g))
		if (LAYERS.indexOf(target) > LAYERS.indexOf(own))
			problems.push(`${file}: "${own}" imports from "${target}", a layer above it.`);
}

// What is kept on a device belongs to one person of one app.
for (const file of globSync('src/lib/**/*.{svelte,ts}', { cwd: root })) {
	if (/\.(spec|test)\.ts$/.test(file) || file.startsWith('src/lib/storage/')) continue;
	if (/\blocalStorage\b|document\.cookie/.test(read(file)))
		problems.push(`${file}: use personalStorage or savePreference, so it stays with one person.`);
}

// The type scale applies everywhere.
for (const file of globSync('src/**/*.svelte', { cwd: root }))
	if (/text-\[\d+(\.\d+)?px\]/.test(read(file)))
		problems.push(`${file}: pixel font size. Use text-2xs, text-xs, text-sm or text-md.`);

// Depth and focus are tokens: a shadow written by hand looks like it came from another theme.
// backdrop-filter redraws everything behind it on each hover, which makes the app feel slow.
for (const file of globSync('src/lib/styles/*.css', { cwd: root })) {
	const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
	if (/backdrop-filter\s*:/.test(css)) problems.push(`${file}: backdrop-filter is too slow.`);
	if (!/(skin|components|shell)\.css$/.test(file)) continue;
	for (const [, value] of css.matchAll(/box-shadow:\s*([^;]+);/g))
		if (
			!/^(none|var\(--miral-[\w-]+\)(,\s*var\(--miral-[\w-]+\))*)$/.test(value.trim()) &&
			!value.includes('100vh') // paints over the browser's autofill colour
		)
			problems.push(`${file}: "box-shadow: ${value.trim().split('\n')[0]}". Use a token.`);
}

if (problems.length) {
	console.error(problems.join('\n'));
	process.exit(1);
}
