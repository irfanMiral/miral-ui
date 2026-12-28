import { SvelteMap } from 'svelte/reactivity';
import type { ListPage, ListQuery, LookupOption, RowState } from '../lib';

/** One of our products, and what it is bought as. */
export interface Match {
	id: string;
	game: string;
	name: string;
	price: number;
	offer: string;
	/** The offer is only a guess. */
	guess: boolean;
	delivery: string;
	from: string;
	live: boolean;
}
interface Offer {
	id: string;
	game: string;
	name: string;
	cost: number;
	stock: number;
}

const games = [
	'Star Harbour',
	'Dune Riders',
	'Pixel Farm',
	'Northern Lights Online',
	'Tiny Empires'
];
/** Sold as one product, so they stand on their own among the games. */
const single = ['Gift card', 'Season pass'];
const amounts = [60, 325, 660, 1800, 3850, 8100];

const offers: Offer[] = games.flatMap((game, g) =>
	amounts.map((amount, i) => ({
		id: `o${g}-${i}`,
		game,
		name: `${game} ${amount} coins (global code, delivered at once)`,
		cost: amount / 50,
		stock: (g * 7 + i * 13) % 40
	}))
);
for (const game of single)
	offers.push({ id: game, game, name: `${game} (global code)`, cost: 20, stock: 9 });
const matches: Match[] = games.flatMap((game, g) =>
	amounts.map((amount, i) => ({
		id: `m${g}-${i}`,
		game,
		name: `${amount} coins`,
		price: amount / 40,
		offer: (g + i) % 3 === 2 ? '' : `o${g}-${i}`,
		guess: (g + i) % 3 === 1,
		delivery: 'code',
		from: '',
		live: (g + i) % 2 === 0
	}))
);
single.forEach((game, i) =>
	matches.splice(i * 7, 0, {
		id: game,
		game,
		name: game,
		price: 25,
		offer: i ? '' : game,
		guess: false,
		delivery: 'code',
		from: '',
		live: true
	})
);

export const isSingle = (row: Match) => single.includes(row.game);

export const offerOf = (id: string) => offers.find((offer) => offer.id === id);
export const money = (amount: number) => `€${amount.toFixed(2)}`;
const wait = () => new Promise((resolve) => setTimeout(resolve, 350));
const view = (row: Match) => (!row.offer ? 'open' : row.guess ? 'guess' : 'done');

/** How many rows each view holds. */
export const counts = $state({ guess: 0, open: 0, done: 0 });
function count() {
	for (const name of ['guess', 'open', 'done'] as const)
		counts[name] = matches.filter((row) => view(row) === name).length;
}
count();

/** Answers a page the way a server would: view, search, sort. */
export async function findMatches(query: ListQuery): Promise<ListPage<Match>> {
	await wait();
	const words = query.search.toLowerCase();
	const found = matches.filter(
		(row) =>
			(!query.filters.view || view(row) === query.filters.view) &&
			`${row.game} ${row.name}`.toLowerCase().includes(words)
	);
	const by = query.sort?.[0];
	if (by) found.sort((a, b) => (by.dir === 'asc' ? 1 : -1) * (a.price - b.price));
	const from = (query.page - 1) * query.limit;
	return { items: found.slice(from, from + query.limit), total: found.length };
}

export const offerSource = (row: Match) => ({
	empty: 'No offer matches.',
	name: (id: string) => offerOf(id)?.name ?? '',
	search: async (typed: string): Promise<LookupOption[]> => {
		await wait();
		const words = typed.toLowerCase().split(' ');
		return offers
			.filter((one) =>
				typed ? words.every((w) => one.name.toLowerCase().includes(w)) : one.game === row.game
			)
			.slice(0, 8)
			.map((one) => ({
				value: one.id,
				label: one.name,
				hint: money(one.cost),
				end: one.stock ? `${one.stock} left` : 'Sold out'
			}));
	}
});

export const states = new SvelteMap<string, RowState>();

/** Takes a moment, and says no to an offer that is sold out. */
export async function saveMatch(changed: Match) {
	states.set(changed.id, { status: { kind: 'busy', text: 'Saving' } });
	await wait();
	const offer = offerOf(changed.offer);
	if (offer?.stock === 0) {
		const text = `${offer.name} is sold out. Choose another offer.`;
		states.set(changed.id, { status: { kind: 'error', text }, tone: 'danger' });
		throw new Error(text);
	}
	matches[matches.findIndex((row) => row.id === changed.id)] = changed;
	states.set(changed.id, { status: { kind: 'saved', text: 'Saved' } });
	count();
}

export async function acceptAll(game?: string) {
	for (const row of matches.filter((one) => (!game || one.game === game) && view(one) === 'guess'))
		await saveMatch({ ...row, guess: false }).catch(() => undefined);
}
