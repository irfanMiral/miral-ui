// Every component of the package has its type file: svelte-package only warns when it cannot write one,
// and an app then gets no types for that part.
import { existsSync, globSync } from 'node:fs';

const missing = globSync('dist/**/*.svelte').filter((file) => !existsSync(`${file}.d.ts`));
if (missing.length > 0) {
	console.error(`No type file for:\n${missing.join('\n')}`);
	process.exit(1);
}
