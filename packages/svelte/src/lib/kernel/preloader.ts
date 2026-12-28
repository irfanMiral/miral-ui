import type { ViewLoader } from './view-loader';
import type { ViewRegistry } from './views';

/** A pointer on its way to somewhere else crosses many rows. It has to rest this long (ms) on one
 *  before its data is asked for. */
const REST = 50;

/** Pages fetched side by side while idle: enough to be done soon on a slow line, few enough to leave
 *  room for what the person asks for. */
const AT_ONCE = 4;

/** Gets pages ready before they are opened: the one that is pointed at first, then all the others
 *  while the app has nothing else to do. A failure here is dealt with when the page is opened. */
export class Preloader {
	readonly #views: ViewRegistry;
	readonly #loader: ViewLoader;
	#resting: ReturnType<typeof setTimeout> | undefined;

	constructor(views: ViewRegistry, loader: ViewLoader) {
		this.#views = views;
		this.#loader = loader;
	}

	/** The code of the page at once, its data when the pointer rests. */
	point(url: string): void {
		clearTimeout(this.#resting);
		const view = this.#views.resolve(url);
		if (!view) return;
		this.#loader.load(view.definition).catch(() => undefined);
		const { prepare } = view.definition;
		if (prepare) this.#resting = setTimeout(() => prepare(view.params, view.query), REST);
	}

	/** Fetches the code of every page, a few at a time. Returns the function that stops it. */
	whenIdle(): () => void {
		let stopped = false;
		const connection = (navigator as { connection?: { saveData?: boolean } }).connection;
		if (connection?.saveData) return () => undefined;
		const left = this.#views.all();
		const work = async () => {
			for (let next = left.shift(); next; next = left.shift()) {
				await idle();
				if (stopped) return;
				// Not through the loader: a page nobody opened must not count as failed or as in use.
				await next.component().catch(() => undefined);
			}
		};
		for (let i = 0; i < AT_ONCE; i++) void work();
		return () => (stopped = true);
	}
}

/** Safari has no `requestIdleCallback`. */
const idle = () =>
	new Promise<void>((resolve) => {
		if ('requestIdleCallback' in globalThis) requestIdleCallback(() => resolve());
		else setTimeout(resolve, 100);
	});
