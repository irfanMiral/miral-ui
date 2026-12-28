#!/usr/bin/env node
// Finds styles for parts and classes that nothing uses.
//
// A ui-sdk part puts its name in data-slot: DialogContent renders data-slot="dialog-content". So a
// slot is used when a component we import, or one that it imports, has that name.

import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const parts = resolve(root, 'node_modules/@ui-sdk/svelte/dist');
const read = (file) => readFileSync(file, 'utf8');

const styles = globSync('src/lib/styles/**/*.css', { cwd: root });
const css = styles.map((file) => read(resolve(root, file))).join('\n');
const sources = globSync('src/**/*.{svelte,ts,html}', { cwd: root }).map((file) =>
	read(resolve(root, file))
);

const seen = new Map();
const queue = sources.flatMap((text) =>
	[...text.matchAll(/@ui-sdk\/svelte\/([a-z-]+)/g)].map((m) => resolve(parts, `${m[1]}.js`))
);
for (let file = queue.pop(); file; file = queue.pop()) {
	if (seen.has(file) || !existsSync(file) || statSync(file).isDirectory()) continue;
	const text = read(file);
	seen.set(file, text);
	for (const [, path] of text.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g))
		queue.push(resolve(dirname(file), path));
}

const code = [...seen.values(), ...sources].join('\n');
const toSlot = (name) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const components = new Set([...code.matchAll(/\b[A-Z][A-Za-z]+\b/g)].map((m) => toSlot(m[0])));
const written = (name) => new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(code);

const all = (pattern) => [...new Set([...css.matchAll(pattern)].map((m) => m[1]))];
const unused = [
	...all(/\[data-slot='([a-z-]+)'\]/g).filter(
		(slot) => !components.has(slot) && !new RegExp(`['"\`]${slot}['"\`]`).test(code)
	),
	...all(/\.(miral-[a-z-]+)/g).filter((name) => !written(name))
];

if (unused.length) {
	console.error(`Styled but never used:\n  ${unused.join('\n  ')}`);
	process.exit(1);
}
