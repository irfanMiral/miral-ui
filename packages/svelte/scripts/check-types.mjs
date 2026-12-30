// Every component of the package has its type file: svelte-package only warns when it cannot write one,
// and an app then gets no types for that part.
import { existsSync, globSync } from 'node:fs';

const missing = globSync('dist/src/**/*.svelte').filter((file) => {
	const typeFile = file.replace(/^dist\/src\//, 'dist/types/').replace(/\.svelte$/, '.d.svelte.ts');
	return !existsSync(typeFile);
});
if (missing.length > 0) {
	console.error(`No type file for:\n${missing.join('\n')}`);
	process.exit(1);
}
